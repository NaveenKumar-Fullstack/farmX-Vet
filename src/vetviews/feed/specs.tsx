import React, {useState} from 'react';
import * as E from '../../vetcore/engine/feed';
import type {Enz, Product} from '../../vetcore/engine/feed';
import * as F from '../../vetcore/feed/store';
import {feed} from '../../vetcore/feed/store';
import {Btn, Card, Check, Chip, Chips, Col, Fix, Grid, Grow, Hint, IconBtn, Note, Num, Panel, Pill, Row, SearchIn, Sel, Sep, T, Table, Toggle} from '../../vetkit';
import {FileDrop} from './inputs';

const NUT_GROUPS = [...new Set(E.NUT.map(x => x.g))];

const Manual: React.FC = () => {
  const {f, manual, manualErr} = feed.use();
  if (!manual) {
    return (
      <>
        <FileDrop title="Take specs from a breed manual" hint="The nutrition page as text. Rows like “Digestible lysine %” are read for the phase you pick." onText={F.readManual} samples={[['Try sample manual text', () => F.readManual('sample manual', E.SAMPLES.manual)]]} />
        {manualErr ? <Note t={manualErr} tone="red" /> : null}
      </>
    );
  }
  return (
    <Panel title={manual.file} right={<Pill t="Text reader" tone="blu" />}>
      <Sel label="Phase column to read" v={String(manual.col)} opts={E.PHASE_ORDER[f.sp].map((p, i) => [String(i), `${i + 1} · ${E.PHASES[p].label}`] as [string, string])} onChange={c => F.readManual(manual.file, manual.text, +c)} />
      <Table
        fit
        cols={[{t: 'Nutrient'}, {t: 'Now', r: true, w: 70}, {t: 'Min', r: true, w: 62}, {t: 'Max', r: true, w: 62}]}
        rows={Object.entries(manual.spec).map(([k, v]) => ({cells: [E.NUTMAP[k].n, E.fx(f.spec[k]?.[0], E.NUTMAP[k].d), E.fx(v[0], E.NUTMAP[k].d), v[1] === null ? '' : E.fx(v[1], E.NUTMAP[k].d)]}))}
      />
      <Chips>
        <Btn t="Use these specs" kind="pri" sm icon="Check" onPress={F.applyManual} />
        <Btn t="Discard" sm onPress={() => F.change(s => (s.manual = null))} />
      </Chips>
    </Panel>
  );
};

const costText = (uc: number) => E.fx(uc, uc < 10 ? 3 : 2);
const Sources: React.FC = () => {
  const {f, lib, res} = feed.use();
  const [k, setK] = useState('cp');
  const N = E.NUTMAP[k];
  const rows = lib
    .filter(g => g.grp !== 'Premix')
    .map(g => ({g, uc: E.unitCost(g, k), now: F.solved() ? res.x[g.id] ?? 0 : 0}))
    .filter((x): x is typeof x & {uc: number} => x.uc !== null)
    .sort((a, b) => a.uc - b.uc)
    .slice(0, 10);
  return (
    <Card L="B" title="Price ceiling and nutrient sources" right={<Pill t={f.priceSpec[1] === null ? 'No ceiling' : `Ceiling ${E.inr(f.priceSpec[1])}/kg`} tone={f.priceSpec[1] === null ? 'gry' : res.priceBind === 'max' ? 'amb' : 'ok'} />}>
      <Num label="Maximum feed price (₹/kg)" v={f.priceSpec[1]} ph="no ceiling" onChange={v => F.edit(x => (x.priceSpec[1] = v))} />
      <Hint t="The price ceiling is never raised for you; if a formula can’t be made, you decide what changes." />
      <T k="h3">Cheapest sources of</T>
      <Chips scroll>
        {['cp', 'me', 'lys', 'met', 'thr', 'ca', 'avp', 'na'].map(x => (
          <Chip key={x} t={E.NUTMAP[x].n.replace('Dig. ', '')} on={x === k} onPress={() => setK(x)} />
        ))}
      </Chips>
      {rows[0] ? <Hint t={`Price ÷ ${N.n} (${N.u})${k === 'me' ? ' × 1,000' : ''}. ${rows[0].g.name}: ₹${E.fx(rows[0].g.price, 1)} ÷ ${E.fx(rows[0].g.v[k], N.d)}${k === 'me' ? ' × 1,000' : ''} = ₹${costText(rows[0].uc)}.`} /> : null}
      <Table
        cols={[{t: 'Ingredient', w: 160}, {t: `${N.n} (${N.u})`, r: true, w: 96}, {t: '₹/kg', r: true, w: 60}, {t: E.unitLabel(k), r: true, w: 120}, {t: 'In formula', r: true, w: 84}]}
        rows={rows.map(({g, uc, now}) => ({cells: [g.name + (f.ing[g.id]?.on ? '' : ' (off)'), E.fx(g.v[k], N.d), E.fx(g.price, 1), costText(uc), now > 1e-6 ? `${E.fx(now, 2)}%` : '–']}))}
      />
    </Card>
  );
};

export const Specs: React.FC = () => {
  const s = feed.use();
  const {f, res} = s;
  const ok = F.solved();
  const src = f.phase === 'custom' ? null : E.breedSrc(f.breed, f.phase);
  return (
    <Col gap={12}>
      <Card L="A" title="Specification source" right={<Pill t={!src ? 'Custom' : src.manual ? 'Breed manual' : src.stand ? 'Stand-in manual' : 'Generic'} tone={!src ? 'blu' : src.manual ? 'ok' : 'amb'} />}>
        <T k="b">{F.specSource(f)}</T>
        {src ? <Hint t={`Source: ${src.src}.`} /> : null}
        <Sel label="Breed" v={E.findBreed(f.breed) ? f.breed : 'none'} opts={[...E.BREEDS[f.sp].map(b => [b.id, b.n] as [string, string]), ['none', 'Generic (no breed)']]} onChange={F.setBreed} />
        <Chips>
          <Chip t="Reload breed specs" onPress={F.reloadSpecs} />
          <Chip t="Save as custom spec" onPress={F.saveSpecs} />
          {s.customSpecs.map((c, i) => (
            <Chip key={c.name} t={c.name} on={f.customLabel === c.name} onPress={() => F.takeSaved(i)} />
          ))}
        </Chips>
        <T k="h3">Breed manual library</T>
        {E.BREEDS[f.sp].map(b => {
          const x = E.breedSrc(b.id, E.PHASE_ORDER[f.sp][0]);
          return (
            <Row key={b.id} between>
              <Grow>
                <T k="s" c="ink2">
                  {b.n}
                </T>
              </Grow>
              <Pill t={x.manual ? 'Manual values' : x.stand ? 'Cobb 500 values' : 'Generic table'} tone={x.manual ? 'ok' : x.stand ? 'amb' : 'gry'} />
            </Row>
          );
        })}
        <Manual />
      </Card>
      <Sources />
      <Card L="C" title="Nutrient specification" right={<Pill t={`${Object.values(f.spec).filter(x => x[0] !== null || x[1] !== null).length} specs`} />}>
        <Hint t="Tinted values are binding: they set the cost. Edit any min or max to customise." />
        <Row gap={8}>
          <Grow>
            <T k="xs">Nutrient</T>
          </Grow>
          {['Min', 'Max', 'Formula'].map(x => (
            <Fix key={x} w={72}>
              <T k="xs" right={x === 'Formula'}>
                {x}
              </T>
            </Fix>
          ))}
        </Row>
        {NUT_GROUPS.map(g => (
          <Col key={g} gap={8}>
            <T k="h3">{g === 'Mycotoxins' ? 'Mycotoxins (maximum in complete feed)' : g}</T>
            {E.NUT.filter(n => n.g === g).map(n => {
              const v = f.spec[n.k] ?? [null, null];
              const b = ok ? res.binding[n.k] : undefined;
              const was = f.specBase?.[n.k];
              return (
                <Row key={n.k} gap={8}>
                  <Grow>
                    <T k="s" c="ink2">
                      {n.n}
                    </T>
                    <T k="xs">{n.u + (was && (was[0] !== v[0] || was[1] !== v[1]) ? ' · flock' : '')}</T>
                  </Grow>
                  <Fix w={72}>{n.tox ? null : <Num name={`${n.n} min`} v={v[0]} onChange={y => F.setSpec(n.k, 0, y)} tone={b === 'min' ? 'amb' : undefined} />}</Fix>
                  <Fix w={72}>
                    <Num name={`${n.n} max`} v={v[1]} onChange={y => F.setSpec(n.k, 1, y)} tone={b === 'max' ? 'amb' : undefined} />
                  </Fix>
                  <Fix w={72}>
                    <T k="b" right>
                      {ok ? E.fx(res.nut[n.k], n.d) : '–'}
                    </T>
                  </Fix>
                </Row>
              );
            })}
          </Col>
        ))}
        <Hint t={E.MYCO_NOTE} />
      </Card>
      {f.ratios.length ? (
        <Card L="D" title="Nutrient ratios">
          {f.ratios.map((q, i) => (
            <Row key={i} gap={8}>
              <Grow>
                <Check t={`${E.NUTMAP[q.num].n} : ${E.NUTMAP[q.den].n}`} sub={ok ? `now ${E.fx(res.nut[q.num] / res.nut[q.den], 2)}` : ''} on={q.on} onPress={() => F.edit(x => (x.ratios[i].on = !q.on))} />
              </Grow>
              <Fix w={72}>
                <Num name="Ratio min" v={q.min} onChange={v => F.edit(x => (x.ratios[i].min = v))} />
              </Fix>
              <Fix w={72}>
                <Num name="Ratio max" v={q.max} onChange={v => F.edit(x => (x.ratios[i].max = v))} />
              </Fix>
            </Row>
          ))}
        </Card>
      ) : null}
    </Col>
  );
};

/* ── Enzymes and additives ── */
const Market: React.FC<{cats: string[]; ph: string; quick: [string, string][]}> = ({cats, ph, quick}) => {
  const [q, setQ] = useState('');
  const found: Product[] = q ? E.searchMarket(q, cats).slice(0, 8) : [];
  return (
    <>
      <SearchIn v={q} onChange={setQ} ph={ph} />
      {q ? null : (
        <Chips>
          {quick.map(([k, t]) => (
            <Chip key={k} t={t} onPress={() => setQ(k)} />
          ))}
        </Chips>
      )}
      {q && !found.length ? <Hint t="No product matches. Try another word." /> : null}
      {found.map(p => (
        <Col key={p.sku} gap={6}>
          <Row top>
            <Grow>
              <T k="b">{p.n}</T>
              <T k="s">{`${p.cat} · ${p.seller} · ${p.pack} · ₹${E.fx(p.price, 0)}/kg`}</T>
              <T k="s">{p.desc}</T>
            </Grow>
            <Btn
              t="Add"
              sm
              kind="dk"
              icon="Plus"
              onPress={() => {
                F.addProduct(p.sku);
                setQ('');
              }}
            />
          </Row>
          <Sep />
        </Col>
      ))}
    </>
  );
};

const Enzyme: React.FC<{e: Enz; i: number}> = ({e, i}) => {
  const [all, setAll] = useState(false);
  const set = (p: Partial<Enz>) => F.edit(f => Object.assign(f.enz[i], p));
  const factor = (e.dose / (e.ref || e.dose || 1)) * (e.cons / 100);
  const nuts = E.NUT.filter(n => !n.tox && !n.derived && (all || e.m[n.k] || e.m0[n.k]));
  return (
    <Panel>
      <Row gap={12}>
        <Toggle on={e.on} label={`Use ${e.n}`} onPress={() => set({on: !e.on})} />
        <Grow>
          <T k="b">{e.n}</T>
          <T k="s">{`${e.sku} · ${E.ENZ_KINDS[e.kind] ?? 'Enzyme'}`}</T>
        </Grow>
        <IconBtn n="Trash2" label={`Remove ${e.n}`} onPress={() => F.edit(f => f.enz.splice(i, 1))} />
      </Row>
      {e.read ? <Note tone="ok" t={`Dose read from the description: “${e.read}”${e.readNote ? ` · ${e.readNote}` : ''}`} /> : <Note t={e.readNote} />}
      <Grid cols={2} wide={4}>
        <Num label="Dose (g/t)" v={e.dose} onChange={v => set({dose: v ?? 0})} />
        <Num label="Matrix dose (g/t)" v={e.ref} onChange={v => set({ref: v ?? 0})} />
        <Num label="₹/kg" v={e.price} onChange={v => set({price: v ?? 0})} />
        <Num label="Credit %" v={e.cons} onChange={v => set({cons: Math.max(0, Math.min(100, v ?? 0))})} />
      </Grid>
      <Row between>
        <T k="h3">Nutrient contribution</T>
        {e.custom ? <Pill t="Customised" tone="blu" /> : null}
      </Row>
      {nuts.map(n => (
        <Row key={n.k} gap={8}>
          <Grow>
            <T k="s" c="ink2">{`${n.n} (${n.u})`}</T>
            <T k="xs">{`Supplier ${e.m0[n.k] ? E.fx(e.m0[n.k], n.d) : '–'}`}</T>
          </Grow>
          <Fix w={88}>
            <Num name={`${n.n} matrix`} v={e.m[n.k] ?? null} onChange={v => F.edit(f => Object.assign(f.enz[i], {m: {...f.enz[i].m, [n.k]: v ?? 0}, custom: true}))} />
          </Fix>
          <Fix w={72}>
            <T k="b" right>
              {e.m[n.k] ? `+${E.fx(e.m[n.k] * factor, n.d)}` : ''}
            </T>
          </Fix>
        </Row>
      ))}
      <Chips>
        <Chip t={all ? 'Show credited nutrients only' : 'Credit another nutrient'} onPress={() => setAll(!all)} />
        {e.custom ? <Chip t="Reset to supplier matrix" onPress={() => set({m: E.clone(e.m0), custom: false})} /> : null}
      </Chips>
      {e.dose > 2 * e.ref ? <Note t="Dose is over twice the matrix dose. Credit scales linearly; check the supplier’s superdosing matrix." /> : null}
    </Panel>
  );
};
export const Enzymes: React.FC = () => {
  const {f} = feed.use();
  return (
    <Col gap={12}>
      <Card L="A" title="Add from FarmX" right={<Pill t="Sample listings" tone="amb" />}>
        <Market cats={['Enzyme']} ph="Search enzymes: phytase, xylanase…" quick={Object.entries(E.ENZ_KINDS)} />
        <Hint t="Choosing a product fills the dose from its description and the matrix from the supplier listing." />
      </Card>
      <Card L="B" title="Enzymes in this formula" right={<Pill t={`${f.enz.filter(e => e.on).length} on`} />}>
        <Hint t="Credited now = your matrix × (dose ÷ matrix dose) × credit %." />
        {f.enz.length ? f.enz.map((e, i) => <Enzyme key={e.id} e={e} i={i} />) : <Hint t="No enzymes yet. Search above." />}
      </Card>
    </Col>
  );
};

export const Additives: React.FC = () => {
  const s = feed.use();
  return (
    <Col gap={12}>
      <Card L="A" title="Add from FarmX" right={<Pill t="Sample listings" tone="amb" />}>
        <Market cats={['Additive', 'Supplement', 'Therapeutic']} ph="Search additives, supplements, therapeutics…" quick={['binder', 'acidifier', 'probiotic', 'vitamin', 'coccidiostat', 'betaine'].map(k => [k, k[0].toUpperCase() + k.slice(1)] as [string, string])} />
        <Hint t="The quantity per tonne is read from the product description. Check it before saving." />
      </Card>
      <Card L="B" title="In this formula" right={<Pill t={`${s.f.add.length} items`} />}>
        <Hint t="Items go in at a fixed dose and their cost is included. Withdrawal days print on the farmer card." />
        {s.f.add.map((a, i) => {
          const set = (p: Partial<typeof a>) => F.edit(f => Object.assign(f.add[i], p));
          const p = E.mkt(a.sku);
          const rx = a.cat === 'Therapeutic';
          return (
            <Panel key={a.uid}>
              <Row gap={10}>
                <Grow>
                  <T k="b">{a.n}</T>
                  <T k="s">{[a.sku, a.cat, p?.seller].filter(Boolean).join(' · ')}</T>
                </Grow>
                {rx ? <Pill t="Prescription" tone="red" /> : null}
                <IconBtn n="Trash2" label={`Remove ${a.n}`} onPress={() => F.edit(f => f.add.splice(i, 1))} />
              </Row>
              {p ? <T k="s">{p.desc}</T> : null}
              {a.read ? <Note tone="ok" t={`Read “${a.read}” → ${a.dose} ${a.unit} per tonne${a.readNote ? ` · ${a.readNote}` : ''}`} /> : <Note t={a.readNote} />}
              <Grid cols={2} wide={5}>
                <Num label="Dose per tonne" v={a.dose} onChange={v => set({dose: v ?? 0})} />
                <Sel
                  label="Unit"
                  v={a.unit}
                  opts={[
                    ['g', 'g'],
                    ['kg', 'kg'],
                  ]}
                  onChange={unit => set({unit})}
                />
                <Num label="Days" v={a.days} onChange={v => set({days: v ?? 0})} />
                <Num label="Withdrawal (days)" v={a.wd} onChange={v => set({wd: v})} />
                <Num label="₹/kg" v={a.price} onChange={v => set({price: v ?? 0})} />
              </Grid>
              {E.BANNED.some(r => r.test(a.n)) ? <Note tone="red" t="Prohibited for food-producing animals and feed in India." /> : null}
              {rx && a.wd === null ? <Note t="Enter the withdrawal period from the product label." /> : null}
              {rx && a.days > 0 ? <Hint t={`Medicated feed for ${E.fx(s.flock, 0)} birds × ${E.fx(s.fintake, 0)} g × ${a.days} days: ${E.fx((s.flock * s.fintake * a.days) / 1e6, 2)} t. Needs a veterinary prescription.`} /> : null}
            </Panel>
          );
        })}
        {s.f.add.length ? null : <Hint t="Nothing added." />}
      </Card>
    </Col>
  );
};

