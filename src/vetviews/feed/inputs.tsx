import React, {useState} from 'react';
import * as E from '../../vetcore/engine/feed';
import type {Formula, Ing, Sp} from '../../vetcore/engine/feed';
import * as F from '../../vetcore/feed/store';
import {feed} from '../../vetcore/feed/store';
import {Badge, Btn, Bullets, Card, Check, Chip, Chips, Col, Dt, Fix, Grid, Grow, Hint, Icon, IconBtn, In, Item, Note, Num, Panel, Pill, Press, Row, SearchIn, Seg, Sel, Sep, Stat, T, Table, type Tone, wide} from '../../vetkit';
import {pickText} from '../../vetkit/platform';

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
/** A formatted inclusion: small ones need three decimals. */
export const pct = (v: number) => E.fx(v, v < 1 ? 3 : 2);
const breedOpts = (sp: Sp): [string, string][] => [...E.BREEDS[sp].map(b => [b.id, b.n] as [string, string]), ['none', 'Generic (no breed)']];

/** Reads a text file where the device can, and always offers the sample or a paste box. */
export const FileDrop: React.FC<{title: string; hint: string; onText: (name: string, text: string) => void; samples?: [string, () => void][]; paste?: string}> = ({title, hint, onText, samples, paste}) => {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const pick = pickText;
  return (
    <Panel>
      <Row gap={12} top>
        <Badge n="Upload" tone="blu" />
        <Grow>
          <T k="b">{title}</T>
          <T k="s">{hint}</T>
        </Grow>
      </Row>
      <Chips>
        {pick ? (
          <Btn
            t="Choose file"
            kind="dk"
            sm
            icon="Upload"
            onPress={() => {
              pick('.csv,.txt').then(f => f && onText(f.name, f.text));
            }}
          />
        ) : null}
        <Chip t="Paste text" on={open} onPress={() => setOpen(!open)} />
        {samples?.map(([t, go]) => (
          <Chip key={t} t={t} onPress={go} />
        ))}
      </Chips>
      {open ? (
        <Col>
          <In v={text} onChange={setText} multi ph={paste ?? 'Paste the text of the report here'} name="Pasted text" />
          <Btn
            t="Read text"
            sm
            kind="dk"
            disabled={!text.trim()}
            onPress={() => {
              onText('Pasted text', text);
              setOpen(false);
            }}
          />
        </Col>
      ) : null}
    </Panel>
  );
};

/* ── Setup ── */
const CustomPhase: React.FC = () => {
  const s = feed.use();
  const c = s.customPhase;
  if (!c) {
    return null;
  }
  const u = E.AGE_UNIT[s.f.sp];
  const set = (p: Partial<typeof c>) => F.change(x => x.customPhase && Object.assign(x.customPhase, p));
  return (
    <Panel title="Custom phase">
      <In label="Phase name" v={c.name} onChange={name => set({name})} />
      <Grid cols={2}>
        <Num label={`From age (${u})`} v={c.from} onChange={from => set({from})} />
        <Num label={`To age (${u})`} v={c.to} onChange={to => set({to})} />
      </Grid>
      <Sel
        label="Start the specs from"
        v={c.start}
        opts={[
          ['blend', 'Breed specs blended over these ages'],
          ['copy', 'A copy of one phase'],
          ['current', 'The specs in use now'],
        ]}
        onChange={v => set({start: v as typeof c.start})}
      />
      {c.start === 'copy' ? <Sel label="Phase to copy" v={c.copy} opts={[...E.PHASE_ORDER[s.f.sp], ...E.EXTRA_PHASES[s.f.sp]].map(p => [p, `${E.PHASES[p].label} (${E.PHASES[p].age})`] as [string, string])} onChange={copy => set({copy})} /> : null}
      <Hint t="After this, every nutrient min and max can be edited on the Specs tab." />
      <Chips>
        <Btn t="Use custom phase" kind="dk" sm icon="Check" onPress={F.takeCustomPhase} />
        <Btn t="Cancel" sm onPress={F.openCustomPhase} />
      </Chips>
    </Panel>
  );
};

const Period: React.FC = () => {
  const s = feed.use();
  const {f} = s;
  const R = f.range;
  const u = E.AGE_UNIT[f.sp];
  const at = E.rangeAges(f);
  const ph = f.phase === 'custom' ? null : E.PHASES[f.phase];
  const src = ph ? E.breedSrc(f.breed, f.phase) : null;
  const need = at ? E.feedNeedT(f.sp, at.a, at.b, s.flock) : 0;
  const set = (p: Partial<Formula['range']>) => F.change(x => Object.assign(x.f.range, p));
  return (
    <Card L="B" title="Feeding period" right={<Pill t={R.mode === 'phase' ? 'By phase' : at ? E.rangeLabel(f) : 'Not set'} tone={R.mode === 'phase' || at ? 'ok' : 'amb'} />}>
      <Seg
        v={R.mode}
        opts={[
          ['phase', 'By phase'],
          ['age', 'Age to age'],
          ['date', 'Date to date'],
        ]}
        onChange={v => F.setRangeMode(v as typeof R.mode)}
      />
      {R.mode === 'phase' ? (
        <>
          <Chips>
            {[...E.PHASE_ORDER[f.sp], ...E.EXTRA_PHASES[f.sp]].map(p => (
              <Chip key={p} t={E.PHASES[p].label} on={f.phase === p} onPress={() => F.setPhase(p)} />
            ))}
            <Chip t="Custom phase" on={f.phase === 'custom' || !!s.customPhase} onPress={F.openCustomPhase} />
          </Chips>
          <CustomPhase />
          <Hint t={ph ? `Age ${ph.age}. ${src?.manual ? 'Specs from the breed manual.' : src?.stand ? 'Cobb 500 manual values stand in for this breed.' : 'Generic table for this breed: import its manual on the Specs tab.'}` : `Custom phase in use: ${f.customLabel}.`} />
        </>
      ) : (
        <>
          {R.mode === 'age' ? (
            <Grid cols={2}>
              <Num label={`From age (${u})`} v={R.from} onChange={from => set({from})} />
              <Num label={`Up to age (${u})`} v={R.to} onChange={to => set({to})} />
            </Grid>
          ) : (
            <Grid cols={2} wide={3}>
              <Dt label={f.sp === 'broiler' ? 'Placement date' : 'Hatch date'} v={R.placed} onChange={placed => set({placed})} />
              <Dt label="From date" v={R.dFrom} onChange={dFrom => set({dFrom})} />
              <Dt label="To date" v={R.dTo} onChange={dTo => set({dTo})} />
            </Grid>
          )}
          <Btn t="Use range specs" kind="dk" sm icon="Check" onPress={F.takeRange} />
          {at ? (
            <>
              <Grid cols={2} wide={3}>
                <Stat label="Covers" value={`${u} ${at.a} to ${at.b}`} sub={E.phasesInRange(f.sp, at.a, at.b).map(p => E.PHASES[p].label).join(' → ')} />
                <Stat label="Feed needed" value={E.fx(need, 2)} unit="t" sub={`${E.fx(s.flock, 0)} birds, typical intake curve`} />
              </Grid>
              <Btn t={`Make ${E.fx(need, 2)} t`} sm onPress={F.takeNeed} />
            </>
          ) : (
            <Hint t={R.mode === 'date' ? 'Ages are worked out from the placement date.' : 'Breed specs are blended day by day, weighted by feed eaten.'} />
          )}
        </>
      )}
    </Card>
  );
};

export const Setup: React.FC = () => {
  const s = feed.use();
  const {f} = s;
  const [intake, setIntake] = useState<number | null>(null);
  const ph = f.phase === 'custom' ? null : E.PHASES[f.phase];
  const setF = (p: Partial<Formula>) => F.change(x => Object.assign(x.f, p));
  // A phone gives the farm name its own line.
  const farm = <In label="Farm" v={f.farm} onChange={v => setF({farm: v})} />;
  const name = <In label="Formula name" v={f.name} onChange={v => setF({name: v})} />;
  return (
    <Col gap={12}>
      <Card L="A" title="Flock and batch" right={<Pill t="Auto-filled" />}>
        {wide ? null : farm}
        <Grid cols={2} wide={4}>
          {wide ? farm : null}
          <In label="Shed" v={f.shed} onChange={shed => setF({shed})} />
          <In label="Batch" v={f.batch} onChange={batch => setF({batch})} />
          {wide ? name : null}
        </Grid>
        {wide ? null : name}
        <Hint t={`Saves in the diet library folder: ${F.willSaveIn({farm: f.farm, sub: f.shed})}`} />
        <Grid cols={1} wide={2}>
          <Seg
            v={f.sp}
            opts={[
              ['broiler', 'Broiler'],
              ['layer', 'Layer'],
              ['breeder', 'Breeder'],
            ]}
            onChange={v => F.setSpecies(v as Sp)}
          />
          <Sel name="Breed" v={E.findBreed(f.breed) ? f.breed : 'none'} opts={breedOpts(f.sp)} onChange={F.setBreed} />
        </Grid>
      </Card>
      <Period />
      <Card L="C" title="Feed form" right={<Pill t={E.FORMS[f.form].label} />}>
        <Grid cols={2}>
          {(['mash', 'crumble'] as const).map(k => (
            <Item key={k} title={E.FORMS[k].label} sub={`${k === 'mash' ? 'Ground and mixed, no heat' : 'Pelleted, then crumbled'} · oil up to ${E.FORMS[k].oilMax}%`} on={f.form === k} onPress={() => F.setForm(k)} />
          ))}
        </Grid>
        <Bullets items={E.FORMS[f.form].notes} />
      </Card>
      <Card L="D" title="Production">
        <Grid cols={2} wide={4}>
          <Num label="Mixer batch (kg)" v={s.mixer} onChange={v => F.change(x => (x.mixer = v || 1000))} />
          <Num label="Tonnes to make" v={f.tons} onChange={v => setF({tons: v ?? 0})} />
          <Num label="Flock size (birds)" v={s.flock} onChange={v => F.change(x => (x.flock = v ?? 0))} />
          <Num label="Intake (g/bird/day)" v={s.fintake} onChange={v => F.change(x => (x.fintake = v ?? 0))} />
        </Grid>
        <Hint t="Flock size and intake size the medicated feed for therapeutics and the feed needed for a range." />
        {f.sp === 'layer' && ph?.intake ? (
          <Panel title="Layer intake correction">
            <Hint t={`Specs assume ${ph.intake} g/bird/day. If birds eat less, concentrations must rise (daily need ÷ intake).`} />
            <Num label="Actual intake (g/bird/day)" v={intake ?? (f.intakeAdj ? f.intake : null)} onChange={setIntake} />
            <Btn t="Adjust specs" sm kind="dk" onPress={() => F.adjustIntake(intake)} />
          </Panel>
        ) : null}
      </Card>
      <Card L="E" title="Note for the farmer">
        <In v={f.note} onChange={note => setF({note})} multi ph="Printed on the farmer’s formula card" name="Note for the farmer" />
      </Card>
    </Col>
  );
};

/* ── Flock data ── */
const FLOCK_TILES = (sp: Sp, age: number | null): [string, string, string, number | null, boolean][] => {
  const at = (c?: E.Curve) => (age === null ? null : E.curveAt(c, age));
  const c = E.CURVES[sp];
  return [
    ['bw', 'Body weight', 'kg', at(c.bw), true],
    ['unif', 'Uniformity', '%', 80, true],
    ['intake', 'Feed intake', 'g/bird/day', at(c.intake), true],
    ...(sp === 'broiler'
      ? ([['fcr', 'FCR', 'cumulative', at(c.fcr), false]] as [string, string, string, number | null, boolean][])
      : ([
          ['ep', 'Egg production', 'hen-day %', at(c.ep), true],
          ['ew', 'Egg weight', 'g', at(c.ew), true],
          ['shell', 'Shell defects', '%', 3, false],
        ] as [string, string, string, number | null, boolean][])),
    ['mort', 'Mortality', '% cumulative', null, false],
  ];
};
/** The FlockData type is indexed by text; the number boxes need numbers. */
const n = (v: number | string | null | undefined) => (typeof v === 'number' ? v : null);

export const Flock: React.FC = () => {
  const s = feed.use();
  const {f, fd} = s;
  const adj = F.flockAdjust();
  const u = E.AGE_UNIT[f.sp];
  const R = E.rangeAges(f);
  const set = (k: string) => (v: number | string | null) => F.change(x => (x.fd[k] = v));
  const net = Object.values(
    adj.changes.reduce<Record<string, {k: string; j: number; from: E.Bound; to: number; why: string[]}>>((m, c) => {
      const x = (m[c.k + c.j] ??= {k: c.k, j: c.j, from: c.from, to: c.to, why: []});
      x.to = c.to;
      const why = c.why.split(/:\s/)[0].replace(/\.$/, '');
      if (!x.why.includes(why)) {
        x.why.push(why);
      }
      return m;
    }, {}),
  ).filter(x => x.from !== x.to);
  const lab: [string, string][] = [
    ['waterNa', 'Water sodium (mg/L)'],
    ['waterCl', 'Water chloride (mg/L)'],
    ['waterTds', 'Water TDS (ppm)'],
    ['feedCp', 'Feed tested CP (%)'],
    ['formCp', 'Formulated CP (%)'],
    ['feedAfb1', 'Feed aflatoxin B1 (ppb)'],
  ];
  return (
    <Col gap={12}>
      <Card L="A" title="Flock files" right={<Pill t={s.fdFiles.length ? `${s.fdFiles.length} read` : 'Optional'} tone={s.fdFiles.length ? 'ok' : 'gry'} />}>
        <FileDrop
          title="Body weights, performance sheets, lab reports or climate logs"
          hint="CSV or text. Values fill the boxes below for you to check."
          onText={F.readFlock}
          samples={[
            ['Sample body weights', () => F.readFlock('sample body weights', E.SAMPLES.bw)],
            ['Sample performance sheet', () => F.readFlock('sample performance sheet', E.SAMPLES.perf)],
            ['Sample climate log', () => F.readFlock('sample climate log', E.SAMPLES.climate)],
          ]}
        />
        {s.fdNotes.length ? <Bullets items={s.fdNotes} /> : null}
        {Object.keys(fd).length ? (
          <Btn
            t="Clear all"
            sm
            onPress={() =>
              F.change(x => {
                x.fd = {};
                x.fdFiles = [];
                x.fdNotes = [];
              })
            }
          />
        ) : null}
      </Card>
      <Card L="B" title="Body weight and performance" right={<Pill t={adj.age === null ? 'Set an age' : `${u} ${adj.age}`} tone={adj.age === null ? 'amb' : 'gry'} />}>
        <Num label={`Age (${u})`} v={n(fd.age)} onChange={set('age')} ph={R ? String(Math.round((R.a + R.b) / 2)) : ''} />
        <Hint t="Blank uses the middle of the feeding period. Standards are typical curves." />
        <Grid cols={2} wide={4}>
          {FLOCK_TILES(f.sp, adj.age).map(([k, label, unit, std, up]) => {
            const v = n(fd[k]);
            const dev = v !== null && std ? (v - std) / std : null;
            const tone: Tone | undefined = dev === null || Math.abs(dev) <= 0.03 ? undefined : (up ? dev < 0 : dev > 0) ? 'red' : 'ok';
            return (
              <Col key={k} gap={4}>
                <Num label={label} v={v} onChange={set(k)} big ph="–" tone={tone} />
                <T k="xs">{`${unit} · ${std === null ? 'no standard' : dev === null ? `standard ${E.fx(std, std < 10 ? 2 : 0)}` : `${dev > 0 ? '+' : ''}${E.fx(dev * 100, 0)}% vs ${E.fx(std, std < 10 ? 2 : 0)}`}`}</T>
              </Col>
            );
          })}
        </Grid>
      </Card>
      <Card L="C" title="Climate" right={adj.heat ? <Pill t={`${adj.heat.n} · THI ${E.fx(adj.thi, 1)}`} tone={adj.heat.lvl >= 2 ? 'red' : adj.heat.lvl ? 'amb' : 'ok'} /> : <Pill t="No readings" />}>
        <Grid cols={3}>
          <Num label="Max temp (°C)" v={n(fd.tmax)} onChange={set('tmax')} />
          <Num label="Min temp (°C)" v={n(fd.tmin)} onChange={set('tmin')} />
          <Num label="Humidity (%)" v={n(fd.rh)} onChange={set('rh')} />
        </Grid>
        <Hint t="Temperature-humidity index at the day’s maximum. Under 27 comfortable, 27–29 mild, 29–31 moderate, 31+ severe." />
      </Card>
      <Card L="D" title="Water and feed lab results">
        <Grid cols={2} wide={4}>
          {lab.map(([k, label]) => (
            <Num key={k} label={label} v={n(fd[k])} onChange={set(k)} ph={k === 'formCp' && F.solved() ? E.fx(s.res.nut.cp, 2) : undefined} />
          ))}
          <Sel
            label="Litter"
            v={String(fd.litter ?? '')}
            opts={[
              ['', 'Not recorded'],
              ['ok', 'Dry'],
              ['wet', 'Wet'],
            ]}
            onChange={set('litter')}
          />
        </Grid>
      </Card>
      <Card L="E" title="Ration adjusted for this flock" right={f.specBase ? <Pill t="Applied" tone="ok" icon="Check" /> : <Pill t={net.length ? `${net.length} spec changes` : 'No changes'} tone={net.length ? 'amb' : 'gry'} />}>
        {net.length ? (
          <Table
            cols={[{t: 'Spec', w: 150}, {t: 'Now', r: true, w: 64}, {t: 'Adjusted', r: true, w: 76}, {t: 'Why', w: 280}]}
            rows={net.map(c => {
              const N = E.NUTMAP[c.k];
              return {cells: [`${N.n} ${c.j ? 'max' : 'min'}`, c.from === null ? '–' : E.fx(c.from, N.d), `${E.fx(c.to, N.d)} ${c.from === null || c.to > c.from ? '▲' : '▼'}`, c.why.join(' · ')]};
            })}
          />
        ) : (
          <Hint t="Enter flock data above. Changes appear here before anything is applied." />
        )}
        <Chips>
          <Btn t={f.specBase ? 'Re-apply with these values' : 'Apply to specs'} kind="pri" sm icon="Check" disabled={!adj.changes.length} onPress={F.applyFlock} />
          {f.specBase ? <Btn t="Undo flock adjustment" sm onPress={F.undoFlock} /> : null}
          {adj.suggest.length || adj.advice.some(a => a.ing) ? <Btn t="Add suggested products" sm icon="Plus" onPress={F.addSuggested} /> : null}
        </Chips>
      </Card>
      {adj.advice.length || adj.suggest.length ? (
        <Card dash>
          <Pill t="Decision support · advisory" tone="blu" />
          {adj.advice.map(a => (
            <Col key={a.t} gap={2}>
              <T k="b">{a.t}</T>
              <T k="s">{a.d}</T>
            </Col>
          ))}
          {adj.suggest.map(sku => (
            <T k="s" key={sku}>{`Suggested product: ${E.mkt(sku)?.n}`}</T>
          ))}
          <Hint t="From the flock data you entered. Nothing changes until you apply it." />
        </Card>
      ) : null}
    </Col>
  );
};

/* ── Ingredients ── */
const NUT_GROUPS = [...new Set(E.NUT.map(x => x.g))];
const Values: React.FC<{v: E.Values; onChange: (k: string, v: E.Bound) => void}> = ({v, onChange}) => (
  <>
    {NUT_GROUPS.map(g => (
      <Col key={g} gap={6}>
        <T k="h3">{g === 'Mycotoxins' ? 'Mycotoxins (lot test)' : g}</T>
        <Grid cols={3} wide={6} gap={8}>
          {E.NUT.filter(x => x.g === g && !x.derived).map(x => (
            <Num key={x.k} label={`${x.n.replace('Dig. ', '')} (${x.u})`} v={v[x.k]} onChange={y => onChange(x.k, y)} />
          ))}
        </Grid>
      </Col>
    ))}
  </>
);

const IngRow: React.FC<{g: Ing}> = ({g}) => {
  const {f, res} = feed.use();
  const [open, setOpen] = useState(false);
  const o = f.ing[g.id];
  const rec = E.recFor(f, g.id);
  const locked = E.isNum(o.lock);
  const now = o.on && F.solved() ? res.x[g.id] ?? 0 : 0;
  const tox = E.TOX.filter(k => (g.v[k] || 0) > (f.spec[k]?.[1] ?? E.MYCO[E.stageOf(f)][k]));
  const tags: [string, Tone][] = [];
  if (g.src !== 'FarmX reference') {
    tags.push([g.src.split(',')[0], 'blu']);
  }
  if (tox.length) {
    tags.push([`${tox.map(k => E.NUTMAP[k].n.split(' ')[0]).join(', ')} high`, 'red']);
  }
  if (E.isCostIng(f, g)) {
    tags.push(['max held', 'gry']);
  }
  if (o.on && rec !== null && o.max > rec + 1e-9) {
    tags.push(['max above rec.', 'amb']);
  }
  return (
    <Col gap={10}>
      <Row gap={10}>
        <Check t="" on={o.on} onPress={() => F.setIng(g.id, {on: !o.on})} />
        <Grow>
          <Press onPress={() => setOpen(!open)} label={`${g.name}, details`}>
            <T k="b">{g.name}</T>
            <T k="s">{`${locked ? `locked ${E.fx(o.lock, 2)}%` : `${E.fx(o.min, 1)}–${E.fx(o.max, 1)}%`} · ₹${E.fx(g.price, 1)}/kg`}</T>
          </Press>
          {tags.length ? (
            <Row wrap gap={5}>
              {tags.map(([t, tone]) => (
                <Pill key={t} t={t} tone={tone} />
              ))}
            </Row>
          ) : null}
        </Grow>
        {now > 1e-6 ? <T k="b">{`${pct(now)}%`}</T> : null}
        <IconBtn n={locked ? 'Lock' : 'Unlock'} on={locked} label={locked ? `Unlock ${g.name}` : `Lock ${g.name}`} onPress={() => F.toggleLock(g.id)} />
        {wide ? <IconBtn n={open ? 'ChevronDown' : 'ChevronRight'} label={`${g.name}, details`} onPress={() => setOpen(!open)} /> : null}
      </Row>
      {open ? (
        <Panel>
          <Grid cols={2} wide={4}>
            <Num label="Min %" v={o.min} onChange={v => F.setIng(g.id, {min: v ?? 0})} />
            <Num label="Max %" v={o.max} onChange={v => F.setIng(g.id, {max: v ?? 100})} />
            <Num label="₹/kg" v={g.price} onChange={v => F.setPrice(g.id, v)} />
            <Num label="Lock at %" v={o.lock ?? null} ph="not locked" onChange={v => F.setIng(g.id, {lock: v, on: v === null ? o.on : true})} />
          </Grid>
          <Check t="Hold this maximum: don’t ask to raise it" on={!!f.noRaise[g.id]} onPress={() => F.edit(x => (x.noRaise[g.id] = !x.noRaise[g.id]))} />
          <Hint t={`${rec === null ? 'No recommended maximum.' : `Recommended maximum for this phase: ${rec}% (${E.recWhy(g.id)}).`} Source: ${g.src}${g.updated ? `, ${g.updated}` : ''}.`} />
          <Values v={g.v} onChange={(k, v) => F.setValue(g.id, k, v)} />
          <Btn t={E.baseIng(g.id) ? 'Reset to reference values' : 'Remove ingredient'} sm onPress={() => F.resetIng(g.id)} />
        </Panel>
      ) : null}
      <Sep />
    </Col>
  );
};

const NewIngredient: React.FC = () => {
  const {newIng} = feed.use();
  if (!newIng) {
    return null;
  }
  const set = (p: Partial<F.NewIng>) => F.change(x => x.newIng && Object.assign(x.newIng, p));
  return (
    <Panel title="Add ingredient">
      <Grid cols={2} wide={4}>
        <In label="Name" v={newIng.name} onChange={name => set({name})} ph="e.g. Rice polish, lot 14" />
        <Sel label="Group" v={newIng.grp} opts={['Cereal', 'Cereal by-product', 'Plant protein', 'Animal protein', 'Oil & fat', 'Mineral', 'Amino acid', 'Premix'].map(g => [g, g] as [string, string])} onChange={grp => set({grp})} />
        <Num label="₹/kg" v={newIng.price} onChange={price => set({price})} />
        <Num label="Max inclusion %" v={newIng.max} onChange={max => set({max})} />
      </Grid>
      <Values v={newIng.v} onChange={(k, v) => F.change(x => x.newIng && (x.newIng.v[k] = v ?? 0))} />
      <Chips>
        <Btn t="Estimate ME (WPSA)" sm onPress={() => F.change(x => x.newIng && (x.newIng.v.me = Math.round(E.EQUATIONS.wpsa.f(x.newIng.v))))} />
        <Btn t="Add ingredient" sm kind="pri" icon="Plus" onPress={F.saveNewIng} />
      </Chips>
    </Panel>
  );
};

const ingOpts = (list: Ing[]): [string, string][] => list.map(g => [g.id, g.name]);

const LabPanel: React.FC = () => {
  const s = feed.use();
  const l = s.lab;
  if (!l) {
    return (
      <>
        <FileDrop title="Lab or NIR report" hint="Text or CSV. You check every value before it is used." onText={F.readLab} samples={[['Try a sample lab report', () => F.readLab('sample report', E.SAMPLES.lab)]]} />
        {s.labErr ? <Note t={s.labErr} tone="red" /> : null}
      </>
    );
  }
  const base = F.ing(l.target);
  const set = (p: Partial<F.LabReview>) => F.change(x => x.lab && Object.assign(x.lab, p));
  return (
    <Panel title={l.file} right={<Pill t="Text reader" tone="blu" />}>
      <T k="s">{[l.lab, l.report, l.date, l.sample].filter(Boolean).join(' · ')}</T>
      <Sel label="Ingredient it updates" v={l.target} opts={ingOpts(s.lib.filter(g => g.grp !== 'Premix'))} onChange={target => set({target})} />
      <Seg
        v={l.mode}
        opts={[
          ['lot', 'Add as a new lot'],
          ['update', 'Replace the values'],
        ]}
        onChange={v => set({mode: v as 'lot'})}
      />
      {Object.entries(l.values).map(([k, v]) => (
        <Row key={k} gap={10}>
          <Grow>
            <Check t={`${E.NUTMAP[k].n} (${E.NUTMAP[k].u})`} sub={base ? `Database ${E.fx(base.v[k], E.NUTMAP[k].d)}` : ''} on={l.sel[k]} onPress={() => set({sel: {...l.sel, [k]: !l.sel[k]}})} />
          </Grow>
          <Fix w={92}>
            <Num name={E.NUTMAP[k].n} v={v} onChange={y => set({values: {...l.values, [k]: y ?? 0}})} />
          </Fix>
        </Row>
      ))}
      <Check t="Scale amino acids from crude protein when the report has none" on={l.scaleAA} onPress={() => set({scaleAA: !l.scaleAA})} />
      <Check t="Re-estimate ME from the new proximate (WPSA)" on={l.estME} onPress={() => set({estME: !l.estME})} />
      {l.mode === 'lot' ? (
        <Grid cols={2}>
          <In label="Lot name" v={l.lotName} onChange={lotName => set({lotName})} />
          <Num label="₹/kg for this lot" v={l.price} onChange={price => set({price})} />
        </Grid>
      ) : null}
      <Chips>
        <Btn t={l.mode === 'lot' ? 'Add lot and use it' : 'Update the ingredient'} kind="pri" sm icon="Check" onPress={F.applyLab} />
        <Btn t="Discard" sm onPress={() => F.change(x => (x.lab = null))} />
      </Chips>
    </Panel>
  );
};

const NirPanel: React.FC = () => {
  const s = feed.use();
  const {nir} = s;
  const g = F.ing(nir.target);
  const set = (p: Partial<F.FeedState['nir']>) => F.change(x => Object.assign(x.nir, p));
  return (
    <Panel title="NIR instrument" right={<Pill t={nir.on ? 'Demo connected' : 'Demo'} tone="amb" />}>
      <Note tone="amb" t="Demo only: no instrument is connected, and a scan returns made-up values near the database." />
      {!nir.on ? (
        <>
          <Sel label="Instrument" v={nir.dev} opts={E.NIR_DEVICES.map(d => [d.id, `${d.n} · ${d.link}`] as [string, string])} onChange={dev => set({dev})} />
          <Btn t="Connect NIR (demo)" kind="dk" sm icon="Wifi" onPress={() => set({on: true})} />
        </>
      ) : (
        <>
          <Sel label="Sample on the window" v={nir.target} opts={ingOpts(s.lib.filter(x => !['Mineral', 'Amino acid', 'Premix', 'Oil & fat'].includes(x.grp)))} onChange={target => set({target, prev: null})} />
          <Chips>
            <Btn t="Scan sample (demo)" kind="dk" sm icon="ScanLine" onPress={F.scanNir} />
            <Btn t="Disconnect" sm onPress={() => set({on: false, prev: null})} />
          </Chips>
          {nir.prev && g ? (
            <>
              <Table fit cols={[{t: 'Nutrient'}, {t: 'Database', r: true, w: 84}, {t: 'This scan', r: true, w: 84}]} rows={['dm', 'me', 'cp', 'ee', 'cf', 'ash', 'starch', 'lys', 'met', 'thr'].map(k => ({cells: [E.NUTMAP[k].n, E.nfmt(k, g.v[k]), E.nfmt(k, nir.prev?.[k])]}))} />
              <Chips>
                <Btn t="Add as new lot" kind="pri" sm icon="Plus" onPress={() => F.applyNir('lot')} />
                <Btn t="Replace the values" sm onPress={() => F.applyNir('update')} />
              </Chips>
            </>
          ) : null}
        </>
      )}
    </Panel>
  );
};

export const Ingredients: React.FC = () => {
  const s = feed.use();
  const {f} = s;
  const [src, setSrc] = useState('conv');
  const [grp, setGrp] = useState('on');
  const [q, setQ] = useState('');
  const groups = [...new Set(s.lib.map(g => g.grp))];
  const on = Object.values(f.ing).filter(o => o.on).length;
  const list = s.lib.filter(g => (q ? g.name.toLowerCase().includes(q.toLowerCase()) : grp === 'all' || (grp === 'on' ? f.ing[g.id]?.on : g.grp === grp)));
  return (
    <Col gap={12}>
      <Card L="A" title="Ingredient database" right={<Pill t={`${s.lib.length} ingredients`} />}>
        <Seg
          v={src}
          opts={[
            ['conv', 'Database'],
            ['lab', 'Lab reports'],
            ['nir', 'NIR connect'],
          ]}
          onChange={setSrc}
        />
        {src === 'conv' ? (
          <>
            <Hint t="FarmX reference values for Indian feedstuffs (typical as-fed). Every value can be edited." />
            <Btn t={s.newIng ? 'Close new ingredient' : 'Add ingredient'} sm kind={s.newIng ? 'ol' : 'dk'} icon={s.newIng ? 'X' : 'Plus'} onPress={F.openNewIng} />
            <NewIngredient />
          </>
        ) : src === 'lab' ? (
          <LabPanel />
        ) : (
          <NirPanel />
        )}
      </Card>
      <Card L="B" title="Ingredients and limits" right={<Pill t={`${on} on`} />}>
        <SearchIn v={q} onChange={setQ} ph={`Search ${s.lib.length} ingredients`} />
        <Chips scroll>
          <Chip t="Switched on" on={grp === 'on'} onPress={() => setGrp('on')} />
          <Chip t="All" on={grp === 'all'} onPress={() => setGrp('all')} />
          {groups.map(g => (
            <Chip key={g} t={g} on={grp === g} onPress={() => setGrp(g)} />
          ))}
        </Chips>
        <Hint t="Lock holds an ingredient at its % and the solver works the others around it. Open a row to edit limits, price and values." />
        {groups
          .filter(g => list.some(x => x.grp === g))
          .map(g => (
            <Col key={g} gap={8}>
              <T k="xs">{g}</T>
              {list
                .filter(x => x.grp === g)
                .map(x => (
                  <IngRow key={x.id} g={x} />
                ))}
            </Col>
          ))}
        {list.length ? null : <Row><Icon n="Search" c="mut" /><T k="s">No ingredient matches.</T></Row>}
      </Card>
      <Card L="C" title="Group limits (% of diet)">
        {Object.entries(f.groups).map(([g, v]) => (
          <Row key={g} gap={10}>
            <Grow>
              <T k="s" c="ink2">
                {g}
              </T>
            </Grow>
            {([0, 1] as const).map(j => (
              <Fix key={j} w={72}>
                <Num name={`${g} ${j ? 'max' : 'min'}`} v={v[j]} ph={j ? 'max' : 'min'} onChange={y => F.edit(x => (x.groups[g][j] = y))} />
              </Fix>
            ))}
          </Row>
        ))}
        <Hint t={`Feed form sets the oil group maximum: ${E.FORMS[f.form].oilMax}% for ${cap(f.form).toLowerCase()}.`} />
      </Card>
    </Col>
  );
};
