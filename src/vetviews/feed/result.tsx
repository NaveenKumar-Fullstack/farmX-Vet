import React, {useMemo, useState} from 'react';
import * as E from '../../vetcore/engine/feed';
import type {Break, Formula, Result as Res, Warn} from '../../vetcore/engine/feed';
import * as F from '../../vetcore/feed/store';
import {feed} from '../../vetcore/feed/store';
import {Bar, Btn, Busy, Card, Check, Chip, Chips, Col, Empty, Fix, Grid, Grow, Hint, IconBtn, In, Item, Note, Num, Panel, Pill, Row, Sel, Sep, Sheet, Split, Stat, T, Table, wide} from '../../vetkit';
import {shareText} from '../../vetkit/platform';
import {FileDrop, pct} from './inputs';

const NUT_GROUPS = [...new Set(E.NUT.map(x => x.g))];
const showBreak = (x: Break, v: number) => E.fx(v, x.k ? E.NUTMAP[x.k].d : 2);

export const Checks: React.FC<{warn: Warn[]; title?: string}> = ({warn, title}) => (
  <Card title={title ?? (warn.length ? `${warn.length} checks` : 'All checks pass')} right={<Pill t={warn.some(w => w.lvl === 'red') ? 'Serious' : warn.length ? 'Caution' : 'Clear'} tone={warn.some(w => w.lvl === 'red') ? 'red' : warn.length ? 'amb' : 'ok'} />}>
    {warn.length ? warn.map((w, i) => <Note key={i} tone={w.lvl === 'red' ? 'red' : 'amb'} t={`${w.type}: ${w.text}`} />) : <Hint t="Ingredients within recommended limits, nutrients in range, mycotoxins low." />}
  </Card>
);

const NotFeasible: React.FC = () => {
  const {f, lib} = feed.use();
  const u = E.unmetList(f, lib);
  return (
    <Card title="Not feasible" tone="red" right={f.priceSpec[1] === null ? null : <Pill t="Price ceiling held" tone="amb" />}>
      <T k="b">{`No mix of the switched-on ingredients meets every spec within the limits${f.priceSpec[1] === null ? '' : ` and the ${E.inr(f.priceSpec[1])}/kg ceiling`}.`}</T>
      {u.list.length ? <Table fit cols={[{t: 'Can’t be met'}, {t: 'Spec', r: true, w: 76}, {t: 'Best possible', r: true, w: 92}]} rows={u.list.map(x => ({cells: [x.label, showBreak(x, x.from), showBreak(x, x.to)]}))} /> : u.issues?.map((x, i) => <T key={i} k="s">{x.text}</T>)}
      <Btn t="Decide and optimise" kind="pri" icon="Zap" onPress={F.openCheck} />
    </Card>
  );
};

const Sensitivity: React.FC = () => {
  const {sens} = feed.use();
  const [busy, setBusy] = useState(false);
  return (
    <Card
      title="Cost of binding specs"
      right={
        <Btn
          t="Run"
          sm
          busy={busy}
          onPress={() => {
            setBusy(true);
            setTimeout(() => {
              F.runSensitivity();
              setBusy(false);
            }, 50);
          }}
        />
      }>
      {!sens ? (
        <Hint t="Shows what each binding spec and limit costs per tonne, and the price range over which each ingredient stays in." />
      ) : (
        <>
          <Table
            fit
            cols={[{t: 'Binding spec or limit'}, {t: 'Change', r: true, w: 88}, {t: '₹ per tonne', r: true, w: 84}]}
            rows={[
              ...sens.nut.map(x => ({cells: [`${E.NUTMAP[x.k].n} ${x.t}`, `${x.t === 'min' ? '+' : '−'}${E.fx(x.step, E.NUTMAP[x.k].d)}`, x.d === null ? 'infeasible' : `${x.d >= 0 ? '+' : ''}${E.fx(x.d, 0)}`]})),
              ...sens.lim.map(x => ({cells: [`${x.name} ${x.t} ${E.fx(x.val, 2)}%`, x.t === 'max' ? '+1 point' : '−1 point', x.d === null ? '–' : E.fx(x.d, 0)]})),
            ]}
          />
          <T k="h3">Price ranging</T>
          <Table fit cols={[{t: 'Ingredient'}, {t: '₹/kg', r: true, w: 56}, {t: 'Holds between', r: true, w: 116}]} rows={sens.ing.filter(x => x.used).map(x => ({cells: [x.name, E.fx(x.price, 1), `₹${E.fx(x.lo, 1)} to ${x.hi === null ? 'any' : `₹${E.fx(x.hi, 1)}`}`]}))} />
        </>
      )}
    </Card>
  );
};

const FormulaCard: React.FC<{r: Res}> = ({r}) => {
  const {f, mixer} = feed.use();
  return (
    <Card title="Formula" right={<Pill t={`${E.FORMS[f.form].label} · ${E.fx(mixer, 0)} kg batch`} />} gap={8}>
      {r.items.map(i => {
        const o = f.ing[i.id];
        const rec = i.kind === 'ing' ? E.recFor(f, i.id) : null;
        const locked = !!o && E.isNum(o.lock);
        const at = r.atLim[i.id];
        return (
          <Col key={i.id} gap={6}>
            <Row gap={8}>
              <Grow gap={3}>
                <T k="b">{i.name}</T>
                <T k="s">{`${E.kgFmt((i.pct * mixer) / 100)} per batch · ₹${E.fx(i.price * 10 * i.pct, 0)}/t`}</T>
                <Row wrap gap={5}>
                  {i.kind !== 'ing' ? <Pill t={i.grp} tone={i.grp === 'Therapeutic' ? 'red' : 'gry'} /> : null}
                  {locked ? <Pill t="locked" tone="blu" /> : at ? <Pill t={`at ${at}`} tone="amb" /> : null}
                  {rec !== null && i.pct > rec + 1e-6 ? <Pill t={`above rec. ${rec}%`} tone="amb" /> : null}
                </Row>
              </Grow>
              <T k="b">{`${pct(i.pct)}%`}</T>
              {i.kind === 'ing' ? <IconBtn n={locked ? 'Lock' : 'Unlock'} on={locked} label={locked ? `Unlock ${i.name}` : `Lock ${i.name}`} onPress={() => F.toggleLock(i.id)} /> : <Fix w={44} />}
            </Row>
            <Sep />
          </Col>
        );
      })}
      <Row between>
        <T k="b">Total</T>
        <T k="b">{`100% · ₹${E.fx(r.cost, 0)}/t`}</T>
      </Row>
      <Hint t="Lock an ingredient to hold it at its current %, then press Optimise to re-solve the others." />
      <Chips>
        <Btn t="Batch sheet (CSV)" sm icon="Download" onPress={() => shareText(F.fileName(), F.batchCsv(r, F.feed.s.warn))} />
        <Btn t="Share formula" sm icon="Share2" onPress={() => shareText(`${f.name}.txt`, F.formulaText(r))} />
        <Btn t="Save to diet library" sm icon="Save" onPress={F.saveFormula} />
        <Btn
          t="Edit by hand"
          sm
          icon="PenLine"
          onPress={() => {
            F.manFromResult();
            F.goTab('quick');
          }}
        />
      </Chips>
    </Card>
  );
};

export const Result: React.FC = () => {
  const s = feed.use();
  const {f, res: r, lib, mixer} = s;
  if (!F.solved()) {
    return <NotFeasible />;
  }
  const my = E.mycoReport(f, r, lib);
  const extra = r.items.filter(i => i.kind !== 'ing').reduce((n, i) => n + i.price * 10 * i.pct, 0);
  const main = r.items.filter(i => i.kind === 'ing' && i.pct >= 1);
  const micro = 100 - main.reduce((n, i) => n + i.pct, 0);
  const rx = f.add.filter(a => a.cat === 'Therapeutic');
  const nutrients = (
    <Card title="Nutrient analysis">
      <Table
        fit
        cols={[{t: 'Nutrient'}, {t: 'Formula', r: true, w: 72}, {t: 'Min', r: true, w: 62}, {t: 'Max', r: true, w: 62}]}
        rows={NUT_GROUPS.flatMap(g => [
          {head: g, cells: []},
          ...E.NUT.filter(n => n.g === g).map(n => ({cells: [`${n.n} (${n.u})`, E.fx(r.nut[n.k], n.d), ...[0, 1].map(j => (E.isNum(f.spec[n.k]?.[j]) ? E.fx(f.spec[n.k][j], n.d) : ''))], tone: r.binding[n.k] ? ('amb' as const) : undefined})),
        ])}
      />
    </Card>
  );
  const side = (
    <Col gap={12}>
      <Checks warn={s.warn} />
      <Card title="Mycotoxin risk" right={<Pill t={my.binder ? 'Binder included' : 'No binder'} tone={my.binder ? 'ok' : 'amb'} />}>
        {my.rows
          .filter(m => m.level > 0)
          .map(m => (
            <Col key={m.k} gap={5}>
              <Row between>
                <T k="s" c="ink2">
                  {m.name}
                </T>
                <T k="xs">{`${E.fx(m.ratio * 100, 0)}% of limit`}</T>
              </Row>
              <Row>
                <Bar v={m.ratio * 100} tone={m.ratio > 0.8 ? 'red' : m.ratio > 0.5 ? 'amb' : 'ok'} />
              </Row>
              {m.contrib[0] ? <T k="xs">{`Mostly from ${m.contrib[0].name}: ${E.fx(m.contrib[0].ppb, 1)} ppb`}</T> : null}
            </Col>
          ))}
      </Card>
      <Sensitivity />
      <Card title="Mixing order">
        {F.mixing(r).map((i, n) => (
          <Row key={i.id} gap={10}>
            <Fix w={22}>
              <T k="xs">{String(n + 1)}</T>
            </Fix>
            <Grow>
              <T k="s" c="ink2">{`${i.name}: ${E.kgFmt((i.pct * mixer) / 100)}`}</T>
            </Grow>
            {i.pct < 1 ? <Pill t="hand-add" /> : null}
          </Row>
        ))}
        <Hint t="Micro items under 1% go into a pre-mix carrier first. Oil goes in last." />
      </Card>
      <Card title="Farmer card" sub={f.name} right={<Pill t={E.FORMS[f.form].label} />}>
        <Table fit cols={[{t: 'Ingredient'}, {t: '%', r: true, w: 56}, {t: 'kg / ton', r: true, w: 72}]} rows={[...main.map(i => ({cells: [i.name, E.fx(i.pct, 1), E.fx(i.pct * 10, 0)]})), {cells: ['Premix, minerals, additives', E.fx(micro, 1), E.fx(micro * 10, 0)]}]} />
        <T k="s">{`Note: ${f.note || 'Add a note on Setup.'}`}</T>
        {rx.length ? <T k="s">{`Withdrawal: ${rx.map(a => `${a.n} ${a.wd ?? '?'} days`).join(', ')}`}</T> : null}
      </Card>
    </Col>
  );
  return (
    <Col gap={12}>
      <Grid cols={2} wide={4}>
        <Stat label="Least cost" value={E.inr(r.cost / 1000)} unit="/ kg" sub={`Additives ₹${E.fx(extra, 0)} per t`} tag={f.priceSpec[1] === null ? undefined : <Pill t={`Ceiling ${E.inr(f.priceSpec[1])}`} tone={r.priceBind ? 'amb' : 'ok'} />} />
        <Stat label="ME (AMEn)" value={E.fx(r.nut.me, 0)} unit="kcal/kg" sub={`${E.fx(f.spec.me?.[0], 0)} – ${E.fx(f.spec.me?.[1], 0)}`} tag={<Pill t={r.binding.me ? `Binding at ${r.binding.me}` : 'In range'} tone={r.binding.me ? 'red' : 'ok'} />} />
        <Stat label="Dig. lysine" value={E.fx(r.nut.lys, 3)} unit="%" sub={`Crude protein ${E.fx(r.nut.cp, 2)}%`} tag={<Pill t={r.binding.lys ? 'Binding' : 'Above minimum'} tone={r.binding.lys ? 'red' : 'ok'} />} />
        <Stat label="Mycotoxin index" value={E.fx(my.index * 100, 0)} unit="% of limits" sub={`Headroom ${E.fx(Math.max(0, 100 - my.max * 100), 0)}%`} tag={<Pill t={my.binder ? 'Binder included' : 'No binder'} tone={my.binder ? 'ok' : 'amb'} />} />
      </Grid>
      <Split
        even
        main={
          <Col gap={12}>
            <FormulaCard r={r} />
            {f.decisions.length ? (
              <Card title="Decisions on this formula" right={<Pill t={`${f.decisions.length} logged`} tone="blu" />}>
                <Table cols={[{t: 'Change', w: 200}, {t: 'From', r: true, w: 76}, {t: 'To', r: true, w: 76}, {t: 'Note', w: 180}]} rows={[...f.decisions].reverse().map(x => ({cells: [x.what, x.from === null ? '–' : E.fx(x.from, 3), x.to === null ? (x.what.startsWith('Added') ? '' : 'dropped') : E.fx(x.to, 3), x.note]}))} />
              </Card>
            ) : null}
            {nutrients}
          </Col>
        }
        side={side}
      />
    </Col>
  );
};

/* ── Quick formulation ── */
const Import: React.FC = () => {
  const {man, lib} = feed.use();
  const m = man.imp;
  if (!m) {
    return null;
  }
  const opts: [string, string][] = [['', 'Not matched: skip'], ...lib.map(g => [g.id, g.name] as [string, string])];
  return (
    <Panel title={m.file} right={<Pill t={`Read as ${m.basis}`} tone="blu" />}>
      {m.rows.map((r, i) => (
        <Col key={i} gap={4}>
          <T k="s" c="ink2">{`${r.raw}: ${E.fx(r.pct, 3)}%`}</T>
          <Sel name={r.raw} v={r.id ?? ''} opts={opts} onChange={id => F.change(s => s.man.imp && (s.man.imp.rows[i].id = id || null))} />
        </Col>
      ))}
      <Hint t="Premixes and enzymes come from their tabs at fixed doses, so they are skipped here." />
      <Chips>
        <Btn t={`Load ${m.rows.filter(r => r.id).length} rows`} kind="pri" sm icon="Check" onPress={F.takeImport} />
        <Btn t="Cancel" sm onPress={() => F.change(s => (s.man.imp = null))} />
      </Chips>
    </Panel>
  );
};

export const LiveNutrients: React.FC<{r: Res}> = ({r}) => {
  const {f} = feed.use();
  const [k, setK] = useState('cp');
  const st = E.specStatus(f, r);
  const met = st.filter(x => x.st === 'ok').length;
  return (
    <Card title="Live nutrients" right={<Pill t={`${met} of ${st.length} specs met`} tone={met === st.length ? 'ok' : 'red'} />}>
      <Hint t="Change a min or max here to adjust the spec quickly." />
      {NUT_GROUPS.map(g => (
        <Col key={g} gap={7}>
          <T k="h3">{g}</T>
          {E.NUT.filter(n => n.g === g).map(n => {
            const x = st.find(y => y.k === n.k);
            return (
              <Row key={n.k} gap={6}>
                <Grow>
                  <T k="s" c="ink2">
                    {n.n}
                  </T>
                  <T k="xs" c={!x || x.st === 'ok' ? 'mut' : 'red'}>
                    {!x || x.st === 'ok' ? n.u : `${x.st === 'lo' ? 'Low' : 'High'} ${x.gap > 0 ? '+' : ''}${E.fx(x.gap, n.d)}`}
                  </T>
                </Grow>
                <Fix w={64}>
                  <T k="b" right c={!x || x.st === 'ok' ? 'ink' : 'red'}>
                    {E.fx(r.nut[n.k], n.d)}
                  </T>
                </Fix>
                {([0, 1] as const).map(j => (
                  <Fix key={j} w={66}>{n.tox && !j ? null : <Num name={`${n.n} ${j ? 'max' : 'min'}`} ph={j ? 'max' : 'min'} v={f.spec[n.k]?.[j] ?? null} onChange={v => F.setSpec(n.k, j, v)} />}</Fix>
                ))}
              </Row>
            );
          })}
        </Col>
      ))}
      <Sel label="Who supplies" v={k} opts={E.NUT.map(n => [n.k, n.n] as [string, string])} onChange={setK} />
      {E.contribution(r, k)
        .slice(0, 8)
        .map(c => (
          <Row key={c.id} gap={8}>
            <Grow>
              <T k="s" c="ink2">
                {c.name}
              </T>
            </Grow>
            <Fix w={80}>
              <Row>
                <Bar v={c.share} tone="blu" />
              </Row>
            </Fix>
            <Fix w={40}>
              <T k="xs" right>{`${E.fx(c.share, 0)}%`}</T>
            </Fix>
          </Row>
        ))}
    </Card>
  );
};

export const Quick: React.FC = () => {
  const s = feed.use();
  const {f, man, lib, mixer} = s;
  const r = F.manResult();
  const off = r.total - 100;
  const load = (v: string) => {
    const saved = s.my.find(m => m.id === v);
    if (saved) {
      F.manLoad(saved.f, saved.man);
    } else {
      F.manLoad(F.fromGallery(+v.slice(1)));
    }
  };
  const start = (
    <Card L="A" title="Start from">
      <Sel label="Existing formula" v="" ph="Load a formula…" opts={[...s.my.map(m => [m.id, `${m.name} · ${m.date}`] as [string, string]), ...E.GALLERY.map((g, i) => [`g${i}`, `${g.name} (ready-made)`] as [string, string])]} onChange={load} />
      <Chips>
        <Chip t="Copy the solver result" disabled={!F.solved()} onPress={F.manFromResult} />
        <Chip t="Switched-on ingredients" onPress={F.manFromOn} />
      </Chips>
      <FileDrop title="Check a formula you already have" hint="One line per ingredient with %, kg per tonne or parts." paste={'Maize, 560\nSoybean meal 46%, 330'} onText={F.readFormula} samples={[['Try a sample formula', () => F.readFormula('sample formula', E.SAMPLES.formula)]]} />
      <Import />
    </Card>
  );
  if (!man.rows.length) {
    return (
      <Col gap={12}>
        {start}
        <Card L="B" title="Live editor">
          <Empty icon="PenLine" title="No formula loaded" t="Pick a starting point above. Then type inclusion levels and watch nutrients, cost and checks update as you go." />
        </Card>
      </Col>
    );
  }
  const editor = (
    <Card L="B" title="Live editor" right={<Pill t={`${E.fx(r.total, 2)}% total`} tone={Math.abs(off) > 0.005 ? 'red' : 'ok'} />}>
      <Row wrap gap={6}>
        <Pill t={`${E.inr(r.cost / 1000)}/kg`} />
        <Pill t={`CP ${E.fx(r.nut.cp, 1)}%`} />
        <Pill t={`ME ${E.fx(r.nut.me, 0)}`} />
      </Row>
      {man.rows.map((row, i) => {
        const g = F.ing(row.id);
        if (!g) {
          return null;
        }
        const fill = man.auto && row.id === man.fill && !row.lock;
        const rec = E.recFor(f, row.id);
        const step = row.pct >= 5 ? 1 : 0.1;
        const put = (v: number) => F.editMan(m => (m.rows[i].pct = +Math.max(0, Math.min(100, v)).toFixed(4)));
        return (
          <Col key={row.id} gap={6}>
            <Row gap={6}>
              <Grow>
                <T k="b">{g.name}</T>
                <T k="s">{`${E.kgFmt((row.pct * mixer) / 100)} · ₹${E.fx(g.price * 10 * row.pct, 0)}/t`}</T>
              </Grow>
              {fill ? <Pill t="balances" tone="blu" /> : rec !== null && row.pct > rec + 1e-6 ? <Pill t={`above ${rec}%`} tone="amb" /> : null}
              <IconBtn n={row.lock ? 'Lock' : 'Unlock'} on={row.lock} label={`Lock ${g.name}`} onPress={() => F.editMan(m => (m.rows[i].lock = !m.rows[i].lock))} />
              <IconBtn n="X" label={`Remove ${g.name}`} onPress={() => F.editMan(m => m.rows.splice(i, 1))} />
            </Row>
            <Row gap={8}>
              <IconBtn n="Minus" label={`Less ${g.name}`} onPress={() => !fill && put(row.pct - step)} />
              <Grow>
                <Num name={`${g.name} %`} v={+row.pct.toFixed(3)} readOnly={fill} onChange={v => put(v ?? 0)} />
              </Grow>
              <IconBtn n="Plus" label={`More ${g.name}`} onPress={() => !fill && put(row.pct + step)} />
            </Row>
            <Sep />
          </Col>
        );
      })}
      {Math.abs(off) > 0.005 ? <Note tone={Math.abs(off) > 1 ? 'red' : 'amb'} t={`Total is ${E.fx(r.total, 2)}%: ${off > 0 ? 'over' : 'short'} by ${E.fx(Math.abs(off), 2)}%.`} /> : null}
      <Sel label="Add ingredient" v="" opts={lib.filter(g => !man.rows.some(x => x.id === g.id)).map(g => [g.id, `${g.name} · ₹${E.fx(g.price, 0)}`] as [string, string])} onChange={id => F.editMan(m => m.rows.push({id, pct: 0, lock: false}))} />
      <Check t="Keep 100% by adjusting one ingredient" on={man.auto} onPress={() => F.editMan(m => (m.auto = !m.auto))} />
      {man.auto ? <Sel label="Ingredient that balances" v={man.fill} opts={man.rows.map(x => [x.id, F.ingName(x.id)] as [string, string])} onChange={fillId => F.editMan(m => (m.fill = fillId))} /> : null}
      <Chips>
        <Btn t="Optimise unlocked rows" kind="dk" sm icon="Zap" onPress={F.optimiseMan} />
        <Chip t="Sort by inclusion" onPress={() => F.editMan(m => m.rows.sort((a, b) => b.pct - a.pct))} />
        <Chip t="Save to diet library" onPress={F.saveMan} />
        <Chip t="Batch sheet (CSV)" onPress={() => shareText(F.fileName(), F.batchCsv(r, F.manWarnings(r)))} />
        <Chip t="Clear" onPress={() => F.editMan(m => (m.rows = []))} />
      </Chips>
      <Hint t="Locked rows stay exactly as typed; the solver sets the rest at least cost." />
    </Card>
  );
  return (
    <Col gap={12}>
      {start}
      <Split
        even
        main={editor}
        side={
          <Col gap={12}>
            <LiveNutrients r={r} />
            <Checks warn={F.manWarnings(r).filter(w => w.type !== 'Spec')} />
          </Col>
        }
      />
    </Col>
  );
};

/* ── Diet library ── */
const Diet: React.FC<{f: Formula; name: string; sub: string; onDelete?: () => void}> = ({f, name, sub, onDelete}) => {
  const {lib} = feed.use();
  const prices = lib.map(g => g.price).join();
  // Solving every ready-made diet takes a moment, so it runs again only when a price changes.
  const r = useMemo(() => E.solveFormula(f, F.feed.s.lib, {noElastic: true}), [f, prices]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Card>
      <T k="b">{name}</T>
      <T k="s">{sub}</T>
      {r.status === 'optimal' ? (
        <Row wrap gap={6}>
          <Pill t={`CP ${E.fx(r.nut.cp, 1)}%`} />
          <Pill t={`ME ${E.fx(r.nut.me, 0)}`} />
          <Pill t={`${E.inr(r.cost / 1000)}/kg`} tone="ok" />
        </Row>
      ) : (
        <Pill t="Not feasible at today’s prices" tone="amb" />
      )}
      <Chips>
        <Btn t="Use formula" kind="dk" sm onPress={() => F.takeFormula(f)} />
        {onDelete ? <Btn t="Delete" sm onPress={onDelete} /> : null}
      </Chips>
    </Card>
  );
};
export const Library: React.FC = () => {
  const {my} = feed.use();
  const ready = useMemo(() => E.GALLERY.map((_, i) => F.fromGallery(i)), []);
  return (
    <Col gap={12}>
      <Row between>
        <T k="h2">Saved formulas</T>
        <Pill t={`${my.length} saved`} />
      </Row>
      {my.length ? (
        <Grid cols={1} wide={3}>
          {my.map(m => (
            <Diet key={m.id} f={m.f} name={m.name} sub={`Saved ${m.date}${m.man ? ' · hand formula' : ''}`} onDelete={() => F.change(s => (s.my = s.my.filter(x => x.id !== m.id)))} />
          ))}
        </Grid>
      ) : (
        <Empty icon="FolderOpen" title="Nothing saved yet" t="Use Result, then Save to diet library." />
      )}
      <Row between>
        <T k="h2">Ready-made formulas</T>
        <Pill t={String(ready.length)} />
      </Row>
      <Hint t="Costs re-run at your current ingredient prices and nutrient values." />
      <Grid cols={1} wide={3}>
        {ready.map((f, i) => (
          <Diet key={i} f={f} name={E.GALLERY[i].name} sub={`${E.findBreed(f.breed)?.n}, ${E.PHASES[f.phase].label}. ${E.GALLERY[i].tag}`} />
        ))}
      </Grid>
    </Col>
  );
};

/* ── Check and decide ── */
const preview = (text: string, u: E.Unmet) => {
  const p = E.parseRelax(text, u);
  const N = E.NUTMAP[u.k];
  return p.bad ? 'Not understood: type a number, a % change, “accept best” or “drop”' : p.keep ? `Kept at ${E.fx(u.from, N.d)}` : p.to === null ? 'Spec dropped' : `New ${u.t === 'min' ? 'minimum' : 'maximum'} ${E.fx(p.to, N.d)} (${p.how})`;
};
export const Decide: React.FC = () => {
  const s = feed.use();
  const {f, dec: c, feasible} = s;
  if (feasible) {
    const close = () => F.change(x => (x.feasible = null));
    return (
      <Sheet
        open
        title="Feasible"
        onClose={close}
        footer={
          <Row>
            <Btn t="Close" full onPress={close} />
            <Btn
              t="Open result"
              kind="pri"
              full
              onPress={() => {
                close();
                F.goTab('result');
              }}
            />
          </Row>
        }>
        <Note tone="ok" t={`All specs can be met. Least cost ${E.inr(feasible.cost / 1000)}/kg.`} />
        {s.warn.slice(0, 5).map((w, i) => (
          <Note key={i} tone={w.lvl === 'red' ? 'red' : 'amb'} t={w.text} />
        ))}
      </Sheet>
    );
  }
  if (!c) {
    return null;
  }
  const close = () => F.change(x => (x.dec = null));
  const d = c.d;
  const set = (fn: (x: F.DecisionCard) => void) => F.change(x => x.dec && fn(x.dec));
  const srcK = c.srcK ?? '';
  return (
    <Sheet
      open
      big
      title={d ? 'Decide what changes' : 'Checking the formula'}
      onClose={close}
      footer={
        d ? (
          <Row>
            <Btn t="Best possible" full disabled={!d.best} onPress={F.applyBest} />
            <Btn t="Apply and optimise" kind="pri" full onPress={F.applyDecisions} />
          </Row>
        ) : undefined
      }>
      {!d ? (
        <Busy t="Working out what blocks the formula: testing limits, specs and every source in the database." />
      ) : (
        <>
          <Hint t="The formula can’t be made as set. Answer the questions; nothing changes until you apply." />
          {d.lim.length ? (
            <Panel title="Ingredient limits are blocking">
              <Hint t={d.limOnly ? 'Changing only these limits makes the formula feasible with every nutrient spec met.' : 'These limits are part of the best possible formula; nutrients below still need your decision.'} />
              {d.lim.map(x => {
                const key = F.limKey(x);
                const pick = c.lim[key] ?? {ch: 'keep', v: null};
                const rec = x.id ? E.recFor(f, x.id) : null;
                return (
                  <Col key={key} gap={8}>
                    <T k="b">{x.label}</T>
                    <T k="s">{`now ${E.fx(x.from, 2)}%${rec === null ? '' : ` · recommended max ${rec}%`}`}</T>
                    <Item title={`${x.to > x.from ? 'Raise' : 'Reduce'} to ${E.fx(E.roundOut(x.to, x.t, 1), 1)}%`} sub={rec !== null && x.to > rec ? 'Above recommended' : undefined} radio on={pick.ch === 'raise'} onPress={() => set(y => (y.lim[key] = {ch: 'raise', v: E.roundOut(x.to, x.t, 1)}))} />
                    <Item title={`Keep ${E.fx(x.from, 2)}%`} radio on={pick.ch === 'keep'} onPress={() => set(y => (y.lim[key] = {ch: 'keep', v: null}))} />
                    <Num label="Or set to %" v={pick.ch === 'custom' ? pick.v : null} onChange={v => set(y => (y.lim[key] = {ch: 'custom', v}))} />
                  </Col>
                );
              })}
            </Panel>
          ) : null}
          {d.unmet.length ? (
            <Panel title="These nutrients can’t be met">
              <Hint t="Type a new value (22.5), a change (−3%), “accept best” or “drop”. Or add a source below." />
              {d.unmet.map(u => {
                const key = u.k + u.t;
                const N = E.NUTMAP[u.k];
                const text = c.nut[key] ?? '';
                const put = (v: string) => set(y => (y.nut[key] = v));
                return (
                  <Col key={key} gap={8}>
                    <T k="b">{u.label}</T>
                    <T k="s">{`required ${E.fx(u.from, N.d)} · best possible now ${E.fx(u.best, N.d)} ${N.u}`}</T>
                    <In v={text} onChange={put} ph="Your decision" name={u.label} />
                    <Chips>
                      <Chip t={`Accept best ${E.fx(u.best, N.d)}`} on={text.startsWith('accept')} onPress={() => put('accept best')} />
                      <Chip t="Keep" on={!text || text === 'keep'} onPress={() => put('keep')} />
                      <Chip t="Drop this spec" on={text === 'drop'} onPress={() => put('drop')} />
                    </Chips>
                    <T k="s">{preview(text, u)}</T>
                  </Col>
                );
              })}
            </Panel>
          ) : null}
          {d.unmet.length ? (
            <Panel title="Add a source">
              <Hint t="Ingredients not in the formula yet, least cost first. Limits and the price ceiling are held." />
              <Chips>
                {[...new Set(d.unmet.map(u => u.k))].map(k => (
                  <Chip key={k} t={E.NUTMAP[k].n} on={srcK === k} onPress={() => set(y => (y.srcK = k))} />
                ))}
              </Chips>
              {(d.sources[srcK] ?? []).slice(0, 8).map(x => (
                <Item
                  key={x.id}
                  title={x.name}
                  sub={`${E.fx(x.content, E.NUTMAP[srcK].d)} ${E.NUTMAP[srcK].u} · ₹${E.fx(x.price, 1)}/kg · needs ${E.fx(x.incl, 1)}% (₹${E.fx(x.impact, 0)}/t)`}
                  tick
                  on={c.pick.includes(x.id)}
                  onPress={() => set(y => (y.pick = y.pick.includes(x.id) ? y.pick.filter(i => i !== x.id) : [...y.pick, x.id]))}>
                  <Pill t={x.fixesAll ? 'Solves the formula' : x.fixes ? 'Closes this gap' : 'Helps only'} tone={x.fixesAll ? 'ok' : x.fixes ? 'blu' : 'gry'} />
                </Item>
              ))}
              {(d.sources[srcK] ?? []).length ? null : <Hint t="No other ingredient in the database helps this nutrient." />}
            </Panel>
          ) : null}
          {d.price ? (
            <Panel title="The price ceiling is too low">
              <Hint t={`Your ceiling is ${E.inr(d.price.ceiling)}/kg. Even with every other change, the feed costs ${E.inr(d.price.need)}/kg.`} />
              <Num label="New ceiling (₹/kg)" v={c.price} ph={String(Math.ceil(d.price.need * 10) / 10)} onChange={v => set(y => (y.price = v))} />
            </Panel>
          ) : null}
          <In label="Note for the record (optional)" v={c.note} onChange={note => set(y => (y.note = note))} />
        </>
      )}
    </Sheet>
  );
};

/** The figures that stay in view on every step. */
export const LiveBar: React.FC = () => {
  const {res, f, warn} = feed.use();
  const ok = F.solved();
  return (
    <Row wrap gap={6}>
      <Pill t={ok ? 'Optimal' : 'Not feasible'} tone={ok ? 'ok' : 'red'} />
      {ok ? (
        <>
          <Pill t={`${E.inr(res.cost / 1000)}/kg`} tone="gry" />
          <Pill t={`CP ${E.fx(res.nut.cp, 1)}%`} />
          <Pill t={`ME ${E.fx(res.nut.me, 0)}`} />
          {warn.length ? <Pill t={`${warn.length} checks`} tone="amb" /> : null}
        </>
      ) : null}
      {wide && f.decisions.length ? <Pill t={`${f.decisions.length} decisions`} tone="blu" /> : null}
    </Row>
  );
};
