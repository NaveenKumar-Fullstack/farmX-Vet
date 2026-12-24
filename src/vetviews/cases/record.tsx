import React, {useState} from 'react';
import {LESIONS, SCORE_TEXT, SCORES, SIGNS, type System} from '../../vetcore/cases/library';
import * as D from '../../vetcore/cases/sample';
import * as C from '../../vetcore/cases/store';
import type {CaseDoc, Finding} from '../../vetcore/cases/store';
import {picture} from '../../vetcore/cases/pictures';
import {Badge, Btn, Busy, Card, Check, Chip, Chips, Col, Empty, Frame, Grid, Grow, Hint, IconBtn, In, Item, KV, Note, Num, Panel, PicCheck, Pill, Press, Row, Sel, Seg, Sep, Sheet, Stat, T, Table, wide} from '../../vetkit';
import {say} from '../../vetkit/platform';
import {Spark, Trend} from '../charts';
import {Picture} from './picture';

export type P = {c: CaseDoc};
export const typeText = (r: D.VisitRequest) => `${r.type} · ${r.unit === 'wk' ? `${r.age} wk` : `day ${r.age}`}`;
const n0 = (n: number) => n.toLocaleString('en-IN');

/* ── Request ── */
export const RequestView: React.FC<{r: D.VisitRequest}> = ({r}) => (
  <Col gap={12}>
    <Card>
      <Item flat av={r.owner} title={`${r.farm} · ${r.shed}`} sub={`${r.owner} · ${r.place} · ${r.km} km`} right={<Pill t="Accepted" tone="ok" />} />
      <T>{`“${r.text}”`}</T>
      <Sep />
      <KV k="Flock" v={`${r.breed} · ${r.unit === 'wk' ? `${r.age} wk` : `day ${r.age}`}`} />
      <KV k="Birds" v={`${n0(r.live)} live`} />
      <KV k="Visit" v={r.visit} />
      <KV k="Visit fee" v={`₹${n0(r.fee)}`} />
      <KV k="In chat" v={r.attached} />
    </Card>
    <Card title="Chat room" right={<Pill t={`${r.owner}`} />}>
      {D.CHAT(r).map((m, i) => (
        <Panel key={i}>
          <Row between>
            <T k="xs">{m.who === 'vet' ? 'You' : r.owner}</T>
            <T k="xs">{m.at}</T>
          </Row>
          <T k="s" c="ink2">
            {m.t}
          </T>
        </Panel>
      ))}
    </Card>
  </Col>
);

/* ── Performance document ── */
export const NO_DOC = 'none';
export const DocKind: React.FC<P & {v: string; onPick: (v: string) => void}> = ({v, onPick}) => (
  <Col>
    <Hint t="FarmX reads farm KYC, performance, vaccine and treatment history from it." />
    {(
      [
        ['weekly', 'Weekly', 'Latest week. Earlier weeks come from past reports.', 'CalendarDays'],
        ['monthly', 'Monthly', 'One calendar month of records.', 'FileText'],
        ['cumulative', 'Cumulative', 'Placement to date. Includes vaccine and treatment history.', 'FileSpreadsheet'],
        [NO_DOC, 'No performance document', 'Use other documents or enter the farm KYC yourself, then go to clinical signs.', 'PenLine'],
      ] as const
    ).map(([k, t, sub, icon]) => (
      <Item key={k} icon={icon} title={t} sub={sub} radio on={v === k} onPress={() => onPick(k)} />
    ))}
  </Col>
);
const SOURCES = [
  ['chat', 'Chat gallery'],
  ['phone', wide ? 'Computer' : 'Phone'],
  ['scan', 'Scan'],
] as const;
/** Only the chat gallery has sample files; the other two wait for the upload API. */
const Gallery: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [src, setSrc] = useState('chat');
  return (
    <Col>
      <Seg v={src} opts={SOURCES} onChange={setSrc} />
      {src === 'chat' ? children : <Empty icon={src === 'scan' ? 'ScanLine' : 'Upload'} title="Not connected yet" t="Uploading and scanning start working when the API is connected. Use a sample file from the chat gallery." />}
    </Col>
  );
};
export const DocPick: React.FC<P & {kind: string; v: string; onPick: (v: string) => void}> = ({c, kind, v, onPick}) => {
  const docs = [...D.docsFor(C.requestOf(c.req))].sort((a, b) => +(b.kind === kind) - +(a.kind === kind));
  return (
    <Gallery>
      <Hint t="Sample files that the farmer sent in the chat room." />
      {docs.map(d => (
        <Item key={d.n} icon={d.kind === 'cumulative' ? 'FileSpreadsheet' : 'FileText'} tone={d.kind === kind ? 'ok' : 'gry'} title={d.n} sub={d.sub} radio on={v === d.n} onPress={() => onPick(d.n)} />
      ))}
    </Gallery>
  );
};
export const DocRead: React.FC<P & {busy: boolean}> = ({c, busy}) => {
  const r = C.requestOf(c.req);
  if (busy) {
    return <Busy t={`Reading ${c.file}`} />;
  }
  return (
    <Col>
      <Item icon="FileSpreadsheet" tone="ok" title={c.file} sub={`${c.kind === 'weekly' ? 'Weekly' : c.kind === 'monthly' ? 'Monthly' : 'Cumulative'} · sample file`} />
      <Card>
        {(
          [
            ['User', 'Farm KYC', 'Owner, location, sheds, biosecurity'],
            ['Activity', 'Performance history', `${D.INDICATORS[r.type].length} indicators · ${r.breed} manual matched`],
            ['Syringe', 'Vaccine history', `${D.VACCINES[r.type].length} entries · ${D.VACCINES[r.type].filter(x => !x.ok).length} gap`],
            ['Tablet', 'Treatment history', `${D.COURSES[r.type].length} ${D.COURSES[r.type].length === 1 ? 'course' : 'courses'}`],
          ] as const
        ).map(([icon, t, sub]) => (
          <Item key={t} flat icon={icon} tone="ok" title={t} sub={sub} right={<Pill t="Read" tone="ok" icon="Check" />} />
        ))}
        <Item flat icon="AlertTriangle" tone="amb" title="Values to check" sub="2 cells look unusual. Check them on the next screens." />
      </Card>
    </Col>
  );
};
export const NoDoc: React.FC<P & {v: string; onPick: (v: string) => void}> = ({v, onPick}) => (
  <Col>
    <Hint t="Flock performance and history will be skipped. You can still attach a document later." />
    <Item icon="FolderOpen" title="Start from other documents" sub="Vaccination card, chick invoice, lab report, earlier case report" radio on={v === 'other'} onPress={() => onPick('other')} />
    <Item icon="PenLine" title="Enter farm KYC manually" sub="Shed no., breed, age and bird numbers" radio on={v === 'manual'} onPress={() => onPick('manual')} />
    <Note tone="blu" t="Either way you end at the KYC form, then go straight to clinical signs." />
  </Col>
);
export const OtherDocs: React.FC<P> = ({c}) => (
  <Gallery>
    {D.OTHER_DOCS.map(d => (
      <Item key={d.n} icon="FileText" title={d.n} sub={`Gives: ${d.gives}`} tick on={c.others.includes(d.n)} onPress={() => C.editCase(c.id, x => (x.others = x.others.includes(d.n) ? x.others.filter(o => o !== d.n) : [...x.others, d.n]))} />
    ))}
    <Hint t={c.others.length ? `${c.others.length} selected. FarmX fills what it finds into the KYC form.` : 'Pick any other documents the farmer sent.'} />
  </Gallery>
);

/* ── A Farm KYC ── */
export const KycBlock: React.FC<P> = ({c}) => {
  const [edit, setEdit] = useState(c.source === 'manual');
  const miss = C.kycMissing(c);
  const put = (k: string) => (v: string) => C.editCase(c.id, x => (x.kyc[k] = v));
  const form = edit || miss.length > 0;
  return (
    <Card L="A" title="Farm KYC" right={<Pill t={c.source === 'doc' ? 'From document' : 'Manual'} tone={c.source === 'doc' ? 'ok' : 'blu'} />}>
      {form ? (
        <Grid cols={1} wide={3}>
          {D.KYC_FIELDS.map(([k, label]) =>
            k === 'type' ? (
              <Sel key={k} label="Flock type *" v={c.kyc.type ?? ''} opts={['Layer', 'Broiler', 'Breeder'].map(x => [x, x] as [string, string])} onChange={put(k)} />
            ) : (
              <In key={k} label={C.NEEDED.includes(k) ? `${label} *` : label} v={c.kyc[k] ?? ''} onChange={put(k)} />
            ),
          )}
        </Grid>
      ) : (
        <Grid cols={1} wide={2} gap={14}>
          {D.KYC_FIELDS.map(([k, label]) => (
            <KV key={k} k={label} v={c.kyc[k] || 'Not recorded'} tone={c.kyc[k] ? undefined : 'amb'} />
          ))}
        </Grid>
      )}
      {miss.length ? <Note t="Fill in the shed no., flock type, breed and age to go on." /> : null}
      {miss.length || c.signed ? null : (
        <Row>
          <Btn t={edit ? 'Done editing' : 'Edit fields'} sm icon={edit ? 'Check' : 'PenLine'} onPress={() => setEdit(!edit)} />
        </Row>
      )}
    </Card>
  );
};

/* ── B Performance ── */
const val = (x: D.Indicator) => x.v[x.v.length - 1].toFixed(x.d);
const Detail: React.FC<{x: D.Indicator; layer: boolean; ends: [string, string]}> = ({x, layer, ends}) => {
  const last = x.v.length - 1;
  const std = x.std?.[last] ?? null;
  const u = x.u === '%' ? '%' : ` ${x.u}`;
  return (
    <Col gap={12}>
      <Grid cols={2} wide={4}>
        <Stat label="Flock now" value={val(x)} unit={x.u} tone={x.tone === 'ok' ? undefined : x.tone} />
        {std === null ? null : <Stat label="Standard" value={std.toFixed(x.d)} unit={x.u} sub={x.ref} />}
        {std === null ? null : <Stat label="Gap" value={`${x.v[last] >= std ? '+' : '−'}${Math.abs(x.v[last] - std).toFixed(x.d)}`} unit={x.u} />}
        <Stat label={layer ? 'Since wk 31' : 'Over the period'} value={`${x.v[last] >= x.v[layer ? 6 : 0] ? '+' : '−'}${Math.abs(x.v[last] - x.v[layer ? 6 : 0]).toFixed(x.d)}`} unit={x.u} />
      </Grid>
      <Card>
        <Trend v={x.v} std={x.std} from={ends[0]} to={ends[1]} unit={u} d={x.d} tone={x.tone === 'ok' ? 'ok' : x.tone} h={160} />
        {layer ? null : <Hint t="Only the last value comes from the design; the curve before it is a made-up sample." />}
      </Card>
      {layer ? (
        <>
          <Card title="Same weeks">
            {D.EVENTS.map(([w, t]) => (
              <KV key={t} k={w} v={<T k="s" c="ink2" right>{t}</T>} />
            ))}
          </Card>
          <Card title="Rows from the document">
            <Table fit cols={[{t: 'Week', w: 50}, {t: 'Hens', r: true}, {t: 'Flock', r: true}, {t: 'Standard', r: true}]} rows={[9, 8, 7, 6].map(i => ({cells: [String(D.LAYER.weeks[i]), n0(D.LAYER.hens[i]), x.v[i].toFixed(x.d), x.std ? x.std[i].toFixed(x.d) : '–']}))} />
          </Card>
        </>
      ) : null}
    </Col>
  );
};
export const Indicators: React.FC<P> = ({c}) => {
  const r = C.requestOf(c.req);
  const list = D.INDICATORS[r.type];
  const [at, setAt] = useState<number | null>(null);
  const x = at === null ? null : list[at];
  const layer = r.type === 'Layer';
  const ends: [string, string] = layer ? ['wk 25', 'wk 34'] : r.type === 'Broiler' ? ['day 20', 'day 26'] : ['wk 32', 'wk 38'];
  return (
    <Card L="B" title="Flock indicators" sub={`${r.breed} · ${typeText(r)} against the breed manual`} right={<Pill t={`${list.filter(i => i.tone !== 'ok').length} off`} tone="red" />}>
      <Grid cols={2} wide={4}>
        {list.map((i, n) => (
          <Press key={i.k} label={`${i.n}: ${val(i)} ${i.u}`} onPress={() => setAt(n)}>
            <Stat label={i.n} value={val(i)} unit={i.u} sub={i.ref} tone={i.tone === 'ok' ? undefined : i.tone} tag={<Spark v={i.v} tone={i.tone} />} />
          </Press>
        ))}
      </Grid>
      <Hint t="Open any tile to see its trend against the standard." />
      {x && at !== null ? (
        <Sheet
          open
          big
          title={x.n}
          sub={`${r.farm} · ${r.shed}`}
          onClose={() => setAt(null)}
          footer={
            <Row>
              <Btn t="Indicators" full onPress={() => setAt(null)} />
              <Btn t="Next indicator" kind="dk" full onPress={() => setAt((at + 1) % list.length)} />
            </Row>
          }>
          <Detail key={x.k} x={x} layer={layer} ends={ends} />
        </Sheet>
      ) : null}
    </Card>
  );
};

/* ── C History ── */
export const HistPerf: React.FC<P> = ({c}) => {
  const r = C.requestOf(c.req);
  if (r.type !== 'Layer') {
    const list = D.INDICATORS[r.type];
    return (
      <Card L="C" title="Performance history">
        <Table fit cols={[{t: 'Indicator'}, {t: 'Start', r: true, w: 64}, {t: 'Now', r: true, w: 64}]} rows={list.map(x => ({cells: [x.n, x.v[0].toFixed(x.d), val(x)], tone: x.tone === 'red' ? 'red' : undefined}))} />
        <Hint t="Sample figures. The full daily table comes from the farmer’s document." />
      </Card>
    );
  }
  const L = D.LAYER;
  return (
    <Card L="C" title="Performance history" sub="Newest first. Tinted rows are outside the BV-300 standard.">
      <Table
        cols={[{t: 'Week', w: 62}, {t: 'HD %', r: true, w: 58}, {t: 'Mort %', r: true, w: 62}, {t: 'Feed g', r: true, w: 58}, {t: 'Soft %', r: true, w: 58}, {t: 'Egg g', r: true, w: 58}, {t: 'Body kg', r: true, w: 66}, {t: 'Soiled %', r: true, w: 72}, {t: 'Cracked %', r: true, w: 80}]}
        rows={L.weeks.map((w, i) => ({cells: [`Wk ${w}`, L.hd[i].toFixed(1), L.mort[i].toFixed(2), String(L.feed[i]), L.soft[i].toFixed(1), L.ew[i].toFixed(1), L.bw[i].toFixed(2), L.soiled[i].toFixed(1), L.cracked[i].toFixed(1)], tone: L.std[i] - L.hd[i] > 2 ? ('red' as const) : undefined})).reverse()}
      />
    </Card>
  );
};
export const HistVax: React.FC<P> = ({c}) => {
  const list = D.VACCINES[C.requestOf(c.req).type];
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  return (
    <Card L="C" title="Vaccine history" right={<Pill t={`${list.filter(x => !x.ok).length} gap`} tone="amb" />}>
      {list.map(x => (
        <Item key={x.at + x.n} flat title={x.n} sub={`${x.at} · ${x.route}`} right={<Pill t={x.ok ? 'Done' : 'Not recorded'} tone={x.ok ? 'ok' : 'red'} />} />
      ))}
      {c.added.map((x, i) => (
        <Item key={x + i} flat title={x} sub="Added by you" right={c.signed ? <Pill t="Added" tone="blu" /> : <IconBtn n="Trash2" label={`Remove ${x}`} onPress={() => C.editCase(c.id, d => d.added.splice(i, 1))} />} />
      ))}
      {c.signed ? null : open ? (
        <>
          <In label="Vaccine, age and route" v={name} onChange={setName} ph="IB live booster · wk 30 · drinking water" />
          <Chips>
            <Btn
              t="Add entry"
              sm
              kind="dk"
              disabled={!name.trim()}
              onPress={() => {
                C.editCase(c.id, d => d.added.push(name.trim()));
                setName('');
                setOpen(false);
              }}
            />
            <Btn t="Cancel" sm onPress={() => setOpen(false)} />
          </Chips>
        </>
      ) : (
        <Row>
          <Btn t="Add missing entry" sm icon="Plus" onPress={() => setOpen(true)} />
        </Row>
      )}
    </Card>
  );
};
export const HistTreat: React.FC<P> = ({c}) => (
  <Card L="C" title="Treatment history">
    {D.COURSES[C.requestOf(c.req).type].map(x => (
      <Item key={x.at + x.n} flat title={x.n} sub={`${x.at} · ${x.days} days · ${x.why}`} right={<Pill t={x.out} tone={x.out === 'No change' ? 'amb' : 'ok'} />} />
    ))}
    <Note tone="ok" t="No antimicrobial in the last 30 days, so nothing is under withdrawal." />
  </Card>
);

/* ── D Clinical signs, E Post-mortem ── */
export type Part = 'signs' | 'lesions';
export const systems = (p: Part): System[] => (p === 'signs' ? SIGNS : LESIONS);
export const sysOn = (c: CaseDoc, p: Part) => (p === 'signs' ? c.signSys : c.lesSys);
const where = wide ? 'Each one opens its list below.' : 'Each one gets its own screen next.';
export const Systems: React.FC<P & {part: Part}> = ({c, part}) => (
  <Col>
    <Hint t={part === 'signs' ? `Choose the body systems to examine. ${where}` : `Choose the organ systems with findings. ${where}`} />
    <Grid cols={1} wide={2}>
      {systems(part).map(y => {
        const k = c[part].filter(f => f.sys === y.id).length;
        return <Item key={y.id} icon={y.icon} title={y.n} sub={`${y.list.length} ${part === 'signs' ? 'signs' : 'lesions'}${k ? ` · ${k} selected` : ''}`} tick on={sysOn(c, part).includes(y.id)} onPress={() => C.toggleSystem(c.id, part, y.id)} />;
      })}
    </Grid>
  </Col>
);
export const Findings: React.FC<P & {part: Part; sys: string}> = ({c, part, sys}) => {
  const y = systems(part).find(s => s.id === sys) as System;
  const mine = c[part].filter(f => f.sys === sys);
  const [own, setOwn] = useState('');
  const extra = mine.filter(f => !y.list.includes(f.n)).map(f => f.n);
  return (
    <Card title={y.n} right={<Pill t={`${mine.length} selected`} tone={mine.length ? 'ok' : 'gry'} />} gap={10}>
      <Grid cols={2} wide={4} gap={10}>
        {y.list.map(n => (
          <PicCheck key={n} t={n} on={mine.some(f => f.n === n)} onPress={() => C.toggleFinding(c.id, part, sys, n)}>
            <Picture n={n} />
          </PicCheck>
        ))}
      </Grid>
      {extra.map(n => (
        <Check key={n} t={n} sub="Added by you" on onPress={() => C.toggleFinding(c.id, part, sys, n)} />
      ))}
      <Hint t="The pictures are drawings to help you pick, not photos of this flock." />
      <Row>
        <Grow>
          <In v={own} onChange={setOwn} ph="Custom finding" max={60} />
        </Grow>
        <Btn
          t="Add"
          sm
          disabled={!own.trim() || mine.some(f => f.n === own.trim())}
          onPress={() => {
            C.toggleFinding(c.id, part, sys, own.trim());
            setOwn('');
          }}
        />
      </Row>
    </Card>
  );
};
export const Rate: React.FC<P & {part: Part; f: Finding}> = ({c, part, f}) => {
  const set = (p: Partial<Finding>) => C.rate(c.id, part, f.n, p);
  return (
    <Col gap={12}>
      <Row gap={12}>
        {picture(f.n) ? (
          <Frame w={132}>
            <Picture n={f.n} />
          </Frame>
        ) : null}
        <Grow>
          <T k="h2">{f.n}</T>
          <T k="s">{systems(part).find(y => y.id === f.sys)?.n}</T>
        </Grow>
      </Row>
      <T k="xs">Severity</T>
      <Seg v={f.sev} opts={C.SEVS.map(s => [s, s] as [string, string])} onChange={v => set({sev: v as Finding['sev']})} />
      {part === 'signs' ? (
        <>
          <T k="xs">Flock affected</T>
          <Chips>
            {C.PCTS.map(p => (
              <Chip key={p} t={p} on={f.pct === p} onPress={() => set({pct: p})} />
            ))}
          </Chips>
        </>
      ) : (
        <>
          <Row between>
            <T k="xs">Birds with this lesion</T>
            <T k="xs">{`${f.birds.length} of ${c.birds}`}</T>
          </Row>
          {c.perBird ? (
            <Chips>
              {Array.from({length: c.birds}, (_, i) => i + 1).map(b => (
                <Chip key={b} t={`B${b}`} on={f.birds.includes(b)} onPress={() => set({birds: f.birds.includes(b) ? f.birds.filter(x => x !== b) : [...f.birds, b].sort((a, z) => a - z)})} />
              ))}
            </Chips>
          ) : (
            <Hint t="Pooled: one finding for all birds opened." />
          )}
        </>
      )}
      <Row>
        <Btn
          t={f.photos ? `${f.photos} sample ${f.photos === 1 ? 'photo' : 'photos'}` : 'Add photo'}
          sm
          icon="Camera"
          onPress={() => {
            set({photos: (f.photos ?? 0) + 1});
            say('Sample photo added (demo)');
          }}
        />
      </Row>
    </Col>
  );
};
/** Everything recorded in one section. Tapping a row opens it for a change. */
export const Recorded: React.FC<P & {part: Part}> = ({c, part}) => {
  const [open, setOpen] = useState<string | null>(null);
  const f = c[part].find(x => x.n === open);
  return (
    <Card L={part === 'signs' ? 'D' : 'E'} title={part === 'signs' ? 'Clinical signs recorded' : 'Post-mortem recorded'} right={<Pill t={String(c[part].length)} tone={c[part].length ? 'ok' : 'gry'} />} gap={4}>
      {c[part].map(x => (
        <Item key={x.n} flat pic={picture(x.n) ? <Picture n={x.n} /> : undefined} title={x.n} sub={part === 'signs' ? C.signText(x) : C.lesionText(c, x)} right={<Pill t={x.sev} tone={x.sev === 'Severe' ? 'red' : x.sev === 'Moderate' ? 'amb' : 'gry'} />} onPress={c.signed ? undefined : () => setOpen(x.n)} />
      ))}
      {c[part].length ? null : <Hint t={part === 'signs' ? 'No clinical signs recorded.' : 'No lesions recorded.'} />}
      {part === 'lesions' ? <Hint t={`Enteric lesion scores: ${SCORES.map(s => `${s.n.split(' ')[0]} ${c.scores[s.k]}`).join(', ')}`} /> : null}
      {f ? (
        <Sheet open title="Change finding" onClose={() => setOpen(null)} footer={<Btn t="Done" kind="pri" onPress={() => setOpen(null)} />}>
          <Rate c={c} part={part} f={f} />
        </Sheet>
      ) : null}
    </Card>
  );
};
export const Readings: React.FC<P> = ({c}) => (
  <Card title="Shed readings" right={<Pill t="Optional" />}>
    <Grid cols={2} wide={4}>
      {(
        [
          ['temp', 'Temperature (°C)'],
          ['rh', 'Humidity (%)'],
          ['nh3', 'Ammonia (ppm)'],
          ['light', 'Light (hours)'],
        ] as const
      ).map(([k, t]) => (
        <Num key={k} label={t} v={c.readings[k]} onChange={v => C.editCase(c.id, x => (x.readings[k] = v))} />
      ))}
    </Grid>
  </Card>
);
export const Birds: React.FC<P> = ({c}) => (
  <Card title="Birds opened">
    <Row gap={14}>
      <IconBtn n="Minus" label="One bird less" onPress={() => C.setBirds(c.id, c.birds - 1, c.perBird)} />
      <T k="big">{String(c.birds)}</T>
      <IconBtn n="Plus" label="One bird more" onPress={() => C.setBirds(c.id, c.birds + 1, c.perBird)} />
    </Row>
    <T k="xs">Record lesions</T>
    <Grid cols={1} wide={2}>
      <Item title="Pooled" sub="One finding for all birds opened" radio on={!c.perBird} onPress={() => C.setBirds(c.id, c.birds, false)} />
      <Item title="Per bird" sub="Mark which birds show each lesion" radio on={c.perBird} onPress={() => C.setBirds(c.id, c.birds, true)} />
    </Grid>
  </Card>
);
export const Scores: React.FC<P> = ({c}) => (
  <Card title="Lesion scoring" sub="Coccidiosis · Johnson and Reid" right={<Pill t="Optional" />}>
    {SCORES.map(x => (
      <Col key={x.k} gap={6}>
        <Row gap={10}>
          <Badge n="Bug" tone={c.scores[x.k] > 1 ? 'red' : c.scores[x.k] ? 'amb' : 'gry'} />
          <Grow>
            <T k="b">{x.n}</T>
            <T k="s">{`Score ${c.scores[x.k]}: ${SCORE_TEXT[c.scores[x.k]]}`}</T>
          </Grow>
        </Row>
        <Seg v={String(c.scores[x.k])} opts={[0, 1, 2, 3, 4].map(n => [String(n), String(n)] as [string, string])} onChange={v => C.editCase(c.id, d => (d.scores[x.k] = +v))} />
      </Col>
    ))}
  </Card>
);
