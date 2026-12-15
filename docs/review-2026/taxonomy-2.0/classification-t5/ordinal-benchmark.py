"""Research-only ordinal and constrained projections of the complete T5 catalogue.

Use numpy and scipy. Read the same distance table and initialization as the Node
benchmark. All measurements, including ties, use scripts/map-layout.js.
"""
import json
import subprocess
from pathlib import Path

import numpy as np
from scipy.optimize import minimize
from scipy.spatial.distance import pdist, squareform

HERE = Path(__file__).resolve().parent


def node(code, data=None):
    return json.loads(subprocess.check_output(
        ["node", "-e", code], cwd=HERE, text=True,
        input=json.dumps(data) if data is not None else None))


def fit_problem(steps):
    n = len(steps)
    i, j = np.triu_indices(n, 1)
    d = steps[i, j]
    pair = squareform(np.arange(len(d)))
    other = ~np.eye(n, dtype=bool)
    closest = steps == np.where(other, steps, np.inf).min(axis=1)[:, None]
    outsider = other & ~closest
    a, b, c = np.where(closest[:, :, None] & outsider[:, None, :])
    local = pair[a, b], pair[a, c]
    u, v, w = np.where((steps[:, :, None] < steps[:, None, :]) & other[:, :, None])
    ordinal = pair[u, v], pair[u, w]

    def objective(x, near, far, penalty=None):
        # Terada & von Luxburg eq. 1, unit margin. For the constrained trial
        # add ordinary distance stress, enforcing separation as well as ranks.
        xy = x.reshape(n, 2)
        r = pdist(xy)
        h = np.maximum(0., 1 + r[near] - r[far])
        loss = np.sum(h*h)
        coeff = (np.bincount(near, weights=h, minlength=len(r))
                 - np.bincount(far, weights=h, minlength=len(r)))
        if penalty is not None:
            overlap = np.minimum(r-1, 0.)
            loss = np.sum((r-d)**2) + penalty*(loss + np.sum(overlap**2))
            coeff = (r-d) + penalty*(coeff + overlap)
        g = squareform(2*coeff / np.maximum(r, 1e-12))
        grad = g.sum(axis=1)[:, None]*xy - np.einsum("ij,jk->ik", g, xy)
        return loss, grad.ravel()

    def run(start, method):
        x = np.array(start)
        if method in ("local", "ordinal"):
            pairs = local if method == "local" else ordinal
            fit = minimize(objective, x, args=pairs, jac=True, method="L-BFGS-B",
                           options={"ftol": 1e-10, "maxiter": 3000})
            if not fit.success:
                return None
            return fit.x.tolist()

        # One representative of each nearest set must beat every outsider.
        # Alternate the representative with the layout. The final feasibility
        # check uses every outsider and every point, independently of convergence.
        for weight in (1., 10., 100., 1000., 10000., 100000.):
            radii = squareform(pdist(x.reshape(n, 2)))
            representative = np.where(closest, radii, np.inf).argmin(axis=1)
            active = b == representative[a]
            fit = minimize(objective, x, args=(local[0][active], local[1][active], weight),
                           method="L-BFGS-B", jac=True, options={"ftol": 1e-11})
            x = fit.x
        radii = squareform(pdist(x.reshape(n, 2)))
        gaps = np.where(outsider, radii, np.inf).min(axis=1) - np.where(closest, radii, np.inf).min(axis=1)
        scale = min(gaps.min(), radii[i, j].min())
        # Uniform rescaling repairs small slack without changing any ranks or normalized stress.
        if not np.isfinite(scale) or scale < .98:
            return None
        solution = x / min(1., scale)
        final = squareform(pdist(solution.reshape(n, 2)))
        near = np.where(closest, final, np.inf).min(axis=1)
        far = np.where(outsider, final, np.inf).min(axis=1)
        assert min((far-near).min(), final[i, j].min()) >= 1-1e-9
        return solution.tolist()

    return run, objective, local, ordinal


def main():
    data = node("""
        const {classical,randomStart,smacof}=require('./projection-benchmark');
        const {steps,max}=require('./map').project();
        const d=steps.map(row=>row.map(x=>16*x/max));
        const init=classical(d);
        const starts=[init,...Array.from({length:32},(_,i)=>randomStart(d.length,i+1))];
        const metric=smacof(d,0);
        console.log(JSON.stringify({steps,starts,mds:starts.map(x=>metric(x).xy)}));
    """)
    fit, objective, local, ordinal = fit_problem(np.array(data["steps"]))
    x = np.array(data["starts"][0])
    direction = np.sin(np.arange(len(x)))
    for args in [local, ordinal, (*local, 10.)]:
        ref = np.sum(objective(x, *args)[1]*direction)
        deriv = (objective(x+1e-6*direction, *args)[0]-objective(x-1e-6*direction, *args)[0])/2e-6
        np.testing.assert_allclose(ref, deriv, rtol=1e-5, atol=1e-5)
    for method in ["ordinal", "local", "constrained"]:
        starts = data["mds" if method == "constrained" else "starts"]
        trials = [fit(start, method) for start in starts]
        result = node("""
            const {config,steps,max}=require('./map').project();
            const {measure}=require('../../../../scripts/map-layout').forMatrix(
                steps.map(row=>row.map(d=>d*16/max)),config);
            const {stability}=require('./projection-benchmark');
            const [fixed,...trials]=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
            const ok=trials.filter(Boolean),results=ok.map(measure);
            const stats=key=>results.map(r=>Number(r[key])).sort((a,b)=>a-b);
            const range=key=>{
                const x=stats(key),mid=(x.length-1)/2;
                return [x[0],(x[Math.floor(mid)]+x[Math.ceil(mid)])/2,x.at(-1)];
            };
            console.log(JSON.stringify({fixed:fixed&&measure(fixed),valid:ok.length,
                perfect:results.filter(r=>!r.misses).length,
                misses:range('misses'),ties:range('ties'),stress:range('stress'),spacing:range('spacing'),
                variation:stability(ok.map(xy=>({xy})))}));
        """, trials)
        print(method, result, flush=True)


if __name__ == "__main__":
    main()
