# /// script
# dependencies = ["pandas", "pyarrow", "statsmodels", "patsy"]
# ///
"""Exploratory: daily deaths (MoMo, Murcia) vs PM10. Run after `bun run data`: uv run scripts/health.py"""
import glob, json, subprocess, urllib.request
from pathlib import Path
import numpy as np, pandas as pd, statsmodels.api as sm
from patsy import dmatrix

CACHE = Path('.cache')
momo = CACHE / 'momo_murcia.csv'
if not momo.exists():  # the source file is ~700 MB: keep only our province
    out = subprocess.run("curl -sfL https://momo.isciii.es/public/momo/data | grep -aE '^\"ambito\"|^\"provincia\".*\"Murcia\"'",
                         shell=True, check=True, capture_output=True).stdout
    momo.write_bytes(out)
m = pd.read_csv(momo, dtype=str)
m = m[(m.nombre_sexo == 'todos') & (m.nombre_gedad == 'todos')]
deaths = pd.Series(m.defunciones_observadas.astype(float).values, index=pd.to_datetime(m.fecha_defuncion))
url = ('https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M&community=RE'
       '&longitude=-1.13&latitude=37.99&start=20150101&end=20251231&format=JSON')
t = json.load(urllib.request.urlopen(url, timeout=60))['properties']['parameter']['T2M']
temp = pd.Series({pd.Timestamp(k): v for k, v in t.items() if v > -900})

def pm10(station):
    d = pd.concat(pd.read_parquet(f) for f in glob.glob(f'{CACHE}/2_SP_{station}_*.parquet'))
    d = d[(d.Pollutant == 5) & (d.Validity > 0) & (d.AggType == 'hour')]
    g = d.assign(v=d.Value.astype(float)).query('v >= 0').groupby(d.Start.dt.normalize()).v
    return g.mean()[g.size() >= 18]

f = pd.DataFrame({'y': deaths, 'T': temp}).loc['2015':'2025']
f['pm'] = pd.concat([pm10('30030007'), pm10('30005002')], axis=1).mean(axis=1).reindex(f.index)
f['pm01'] = (f.pm + f.pm.shift(1)) / 2
f['Tl'] = f['T'].rolling(4).mean()
f['t'] = np.arange(len(f)); f['dow'] = f.index.dayofweek
f = f[(f.index < '2020-03-01') | (f.index > '2022-03-31')].dropna()
print(len(f), 'days,', round(f.y.mean(), 1), 'deaths/day')
for k in (4, 7, 10):
    X = dmatrix(f'bs(t,df={k * 11})+bs(T,df=4)+bs(Tl,df=4)+C(dow)', f, return_type='dataframe')
    X['pm'] = f.pm01 / 10
    r = sm.GLM(f.y, X, family=sm.families.Poisson()).fit(scale='X2')
    b, s = r.params['pm'], r.bse['pm']
    print(f'{k} df/year: per 10 ug/m3 %+.2f %% (95%% CI %+.2f to %+.2f)' % tuple(100 * (np.exp(v) - 1) for v in (b, b - 1.96 * s, b + 1.96 * s)))
