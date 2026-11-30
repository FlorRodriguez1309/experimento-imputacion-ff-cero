"""Generate the explicitly simulated Ridge teaching figures, never experiment results.

Requires numpy, scikit-learn==1.9.1 and matplotlib. Run from any directory.
The small example has two variables, so each regression uses the other one.
The real experiment selects 25 predictors from the other 149 variables.
"""
from pathlib import Path
import json
import os
import tempfile

os.environ.setdefault("MPLCONFIGDIR", str(Path(tempfile.gettempdir()) / "ridge-ejemplo-mpl"))

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import sklearn
from sklearn.experimental import enable_iterative_imputer  # noqa: F401
from sklearn.impute import IterativeImputer
from sklearn.linear_model import BayesianRidge
from sklearn.preprocessing import StandardScaler


OUT = Path(__file__).resolve().parents[1] / "docs" / "presentacion" / "assets"
INK, MUTED, ACCENT, LINE = "#21251f", "#686c62", "#d54a2e", "#d5d6c9"


def make_example():
    rng = np.random.default_rng(42)
    consumo = np.linspace(10, 100, 32)
    saldo = 20 + 1.5 * consumo + rng.normal(0, 9, len(consumo))
    x = np.column_stack((saldo, consumo))
    x[[4, 12, 23, 28], 0] = np.nan
    x[[2, 6, 9, 16, 21, 25], 1] = np.nan
    tracked_row = 28
    scaler = StandardScaler()
    z = scaler.fit_transform(x)
    imputer = IterativeImputer(
        estimator=BayesianRidge(), initial_strategy="median", max_iter=10,
        n_nearest_features=25, keep_empty_features=True, random_state=100003,
    ).fit(z)

    # Replay the learned sequence as transform does, keeping each round's value.
    filled = imputer.initial_imputer_.transform(z)
    missing = np.isnan(z)
    trace = [float(scaler.inverse_transform(filled)[tracked_row, 0])]
    final_saldo_model = None
    for step, triplet in enumerate(imputer.imputation_sequence_):
        rows = missing[:, triplet.feat_idx]
        filled[rows, triplet.feat_idx] = triplet.estimator.predict(
            filled[rows][:, triplet.neighbor_feat_idx]
        )
        if triplet.feat_idx == 0:
            final_saldo_model = triplet.estimator
        if (step + 1) % imputer.n_features_with_missing_ == 0:
            trace.append(float(scaler.inverse_transform(filled)[tracked_row, 0]))

    np.testing.assert_allclose(filled, imputer.transform(z), rtol=1e-10, atol=1e-10)
    np.testing.assert_array_equal(filled[~missing], z[~missing])
    return x, tracked_row, scaler, imputer, final_saldo_model, trace


def chart_axes(ylabel, xlabel):
    fig, ax = plt.subplots(figsize=(6.6, 4.25))
    fig.subplots_adjust(left=.15, right=.98, bottom=.18, top=.97)
    ax.set_facecolor("none")
    for edge in ("top", "right"):
        ax.spines[edge].set_visible(False)
    for edge in ("bottom", "left"):
        ax.spines[edge].set_color(LINE)
    ax.tick_params(colors=MUTED, labelsize=15, length=0, pad=8)
    ax.yaxis.grid(True, color=LINE, alpha=.6, linewidth=.7)
    ax.set_axisbelow(True)
    ax.set_xlabel(xlabel, fontsize=16, color=INK, labelpad=12)
    ax.set_ylabel(ylabel, fontsize=16, color=INK, labelpad=12)
    return fig, ax


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    plt.rcParams.update({"font.family": ["Arial", "DejaVu Sans", "sans-serif"], "svg.fonttype": "none"})
    x, row, scaler, imputer, model, trace = make_example()
    consumo_target, initial, final = float(x[row, 1]), trace[0], trace[-1]
    complete = ~np.isnan(x).any(axis=1)
    consumo_grid = np.linspace(5, 104, 100)
    predicted = model.predict(((consumo_grid - scaler.mean_[1]) / scaler.scale_[1])[:, None])
    saldo_grid = predicted * scaler.scale_[0] + scaler.mean_[0]

    fig, ax = chart_axes("Saldo (miles de $)", "Consumo mensual conocido (miles de $)")
    ax.scatter(x[complete, 1], x[complete, 0], s=28, color=MUTED, alpha=.7,
               label="Registros con ambos datos", zorder=3)
    ax.plot(consumo_grid, saldo_grid, color=ACCENT, linewidth=2.2, label="Regresión final")
    ax.scatter([consumo_target], [initial], s=72, edgecolors=MUTED, facecolors="white", zorder=5)
    ax.scatter([consumo_target], [final], s=82, color=ACCENT, marker="D", zorder=5)
    ax.annotate("", xy=(consumo_target, final - 6), xytext=(consumo_target, initial + 6),
                arrowprops={"arrowstyle": "->", "color": ACCENT, "lw": 1.6})
    ax.annotate("Saldo inicial: mediana", (consumo_target, initial), xytext=(-15, -23),
                textcoords="offset points", ha="right", fontsize=15, color=MUTED)
    ax.annotate(f"Saldo estimado: {final:.1f}".replace(".", ","), (consumo_target, final), xytext=(-14, 17),
                textcoords="offset points", ha="right", fontsize=15, color=ACCENT)
    ax.set_xlim(0, 110)
    ax.set_ylim(20, 205)
    ax.set_xticks([0, 25, 50, 75, 100])
    ax.set_yticks([50, 100, 150, 200])
    ax.legend(loc="upper left", frameon=False, fontsize=14, labelcolor=MUTED,
              borderaxespad=.2, handlelength=1.8)
    fig.savefig(OUT / "ridge-regresion.svg", transparent=True)
    plt.close(fig)

    fig, ax = chart_axes("Saldo imputado (miles de $)", "Ronda (0 = relleno inicial)")
    rounds = np.arange(len(trace))
    ax.plot(rounds, trace, color=ACCENT, linewidth=2.2, marker="o", markersize=5.5)
    ax.scatter([0], [initial], s=66, edgecolors=MUTED, facecolors="white", zorder=5)
    ax.annotate(f"Mediana: {initial:.1f}".replace(".", ","), (0, initial),
                xytext=(14, -5), textcoords="offset points", fontsize=15, color=MUTED)
    ax.annotate(f"Último valor: {final:.1f}".replace(".", ","), (rounds[-1], final),
                xytext=(-4, 16), textcoords="offset points", ha="right", fontsize=15, color=ACCENT)
    ax.set_xlim(-.2, max(rounds) + .35)
    ax.set_ylim(min(trace) - 15, max(trace) + 24)
    ax.set_xticks(rounds)
    fig.savefig(OUT / "ridge-rondas.svg", transparent=True)
    plt.close(fig)

    # Matplotlib adds trailing spaces to multiline SVG paths.
    for name in ("ridge-regresion.svg", "ridge-rondas.svg"):
        svg = OUT / name
        svg.write_text("\n".join(line.rstrip() for line in svg.read_text().splitlines()) + "\n")

    payload = {
        "kind": "simulated_teaching_example_not_experiment_results",
        "description": "Saldo y consumo mensual simulados, en miles de pesos. Cada fila representa un cliente en un mes y cada regresión usa la otra variable.",
        "sklearn_version": sklearn.__version__,
        "tracked_row_zero_based": row,
        "observed_monthly_consumption": consumo_target,
        "rounds_run": imputer.n_iter_,
        "balance_after_round_including_initial_median": trace,
        "columns": ["saldo", "consumo_mensual"],
        "units": "miles de pesos",
        "observed_data": [[None if np.isnan(v) else float(v) for v in r] for r in x],
        "actual_experiment_difference": "150 variables, 25 predictoras por variable y ronda.",
    }
    (OUT / "ridge-ejemplo.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({"rounds": imputer.n_iter_, "trace": trace, "output": str(OUT)}))


if __name__ == "__main__":
    main()
