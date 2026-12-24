import React, {useState} from 'react';
import {DISEASES, groupOf, SAMPLES, TESTS} from '../../vetcore/cases/library';
import * as D from '../../vetcore/cases/sample';
import * as C from '../../vetcore/cases/store';
import {long, todayIso} from '../../vetcore/dates';
import {Bar, Btn, Card, Check, Chip, Chips, Col, Empty, Grid, Grow, Hint, Icon, IconBtn, In, Item, KV, Note, Panel, Pill, Row, SearchIn, Seg, Sep, SignPad, Stat, T, wide} from '../../vetkit';
import {printPage, shareText} from '../../vetkit/platform';
import {useMore} from '../charts';
import {Pictures} from './picture';
import type {P} from './record';

/* ── F Tentative diagnosis ── */
export const Suggested: React.FC<P> = ({c}) => {
  const list = C.suggested(c);
  return (
    <Card dash>
      <Row between>
        <Pill t="Decision support · advisory" tone="blu" />
        <T k="xs">Sample rule</T>
      </Row>
      {list.map(x => (
        <Item key={x.d} flat title={x.d} sub={x.why.join(', ')} tick on={c.dx.some(d => d.d === x.d)} onPress={() => C.toggleDx(c.id, x.d)}>
          <Row>
            <Bar v={x.pct} tone="blu" />
            <T k="xs">{`${x.pct}%`}</T>
          </Row>
        </Item>
      ))}
      <Hint t={list.length ? 'Worked out from the findings you recorded. You decide the diagnosis.' : 'Record signs or lesions and matching diseases appear here.'} />
    </Card>
  );
};
export const DxLibrary: React.FC<P> = ({c}) => {
  const [g, setG] = useState(DISEASES[0].g);
  const [q, setQ] = useState('');
  const list = q ? DISEASES.flatMap(x => x.list).filter(d => d.toLowerCase().includes(q.toLowerCase())) : DISEASES.find(x => x.g === g)?.list ?? [];
  return (
    <Card L="F" title="Disease library" right={<Pill t={`${c.dx.length} picked`} tone={c.dx.length ? 'ok' : 'gry'} />}>
      <SearchIn v={q} onChange={setQ} ph="Search a disease" />
      {q ? null : (
        <Chips scroll>
          {DISEASES.map(x => (
            <Chip key={x.g} t={`${x.short} ${x.list.length}`} on={x.g === g} onPress={() => setG(x.g)} />
          ))}
        </Chips>
      )}
      <Grid cols={1} wide={2} gap={4}>
        {list.map(d => (
          <Check key={d} t={d} on={c.dx.some(x => x.d === d)} onPress={() => C.toggleDx(c.id, d)} />
        ))}
      </Grid>
      {list.length ? null : <Hint t="No disease matches." />}
    </Card>
  );
};
export const DxRank: React.FC<P> = ({c}) => (
  <Card L="F" title="Your picks" sub="One primary at most. The order here is the order in the report.">
    {c.dx.map((x, i) => (
      <Panel key={x.d}>
        <Row gap={6}>
          <T k="b">{String(i + 1)}</T>
          <Grow>
            <T k="b">{x.d}</T>
            <T k="s">{groupOf(x.d)}</T>
          </Grow>
          <IconBtn n="ArrowUp" label={`Move ${x.d} up`} onPress={() => C.moveDx(c.id, i, -1)} />
          <IconBtn n="ArrowDown" label={`Move ${x.d} down`} onPress={() => C.moveDx(c.id, i, 1)} />
        </Row>
        <Seg v={x.role} opts={(['Primary', 'Differential', 'Rule out'] as const).map(r => [r, r] as [string, string])} onChange={v => C.setRole(c.id, x.d, v as C.Role)} />
      </Panel>
    ))}
    {c.dx.length ? <In label="Why you think so" v={c.reason} onChange={v => C.editCase(c.id, d => (d.reason = v))} multi /> : <Empty icon="Stethoscope" title="No diagnosis picked" t="Pick one or more from the suggestions or the library." />}
  </Card>
);

/* ── G Diagnosis plan ── */
export const SamplePick: React.FC<P> = ({c}) => (
  <Card L="G" title="Select samples" right={<Pill t={`${Object.keys(c.samples).length} types`} />} gap={4}>
    <Grid cols={1} wide={3} gap={4}>
      {SAMPLES.map(s => (
        <Check key={s.n} t={s.n} on={!!c.samples[s.n]} onPress={() => C.toggleSample(c.id, s.n)} />
      ))}
    </Grid>
  </Card>
);
export const TestPick: React.FC<P> = ({c}) => {
  const near = C.suggestedTests(c);
  const [all, setAll] = useState(near.length ? 'near' : 'all');
  const list = all === 'all' ? TESTS : TESTS.filter(t => near.includes(t) || c.tests.includes(t.n));
  return (
    <Card L="G" title="Select tests and panels" right={<Pill t={`${c.tests.length} picked`} />}>
      <Seg
        v={all}
        opts={[
          ['near', 'Suggested'],
          ['all', 'All tests'],
        ]}
        onChange={setAll}
      />
      {[...new Set(list.map(t => t.g))].map(g => (
        <Col key={g} gap={4}>
          <T k="h3">{g}</T>
          <Grid cols={1} wide={2} gap={4}>
            {list
              .filter(t => t.g === g)
              .map(t => (
                <Check key={t.n} t={t.n} sub={`${t.s} · ${t.days} ${t.days === 1 ? 'day' : 'days'} · ₹${t.fee}${t.later ? ' · only if positive' : ''}`} on={c.tests.includes(t.n)} onPress={() => C.toggleTest(c.id, t.n)} />
              ))}
          </Grid>
        </Col>
      ))}
      {list.length ? <Hint t="Prices and turnaround are sample figures." /> : <Hint t="Pick a diagnosis first, or open all tests." />}
    </Card>
  );
};
export const SampleCounts: React.FC<P> = ({c}) => {
  const p = C.plan(c);
  const put = (n: string, q: number) => C.editCase(c.id, d => (d.samples[n] = Math.max(1, Math.min(200, q))));
  return (
    <Card L="G" title="Number of samples" right={<Pill t={`${p.count} in all`} tone="blu" />}>
      {p.rows.map(r => (
        <Row key={r.n} gap={4}>
          <Grow>
            <T k="b">{r.n}</T>
            <T k="s">{`${r.pool}${r.tests.length ? ` · ${r.tests.length} ${r.tests.length === 1 ? 'test' : 'tests'}` : ' · no test picked'}`}</T>
          </Grow>
          <IconBtn n="Minus" label={`Less ${r.n}`} onPress={() => put(r.n, r.q - 1)} />
          <T k="b">{String(r.q)}</T>
          <IconBtn n="Plus" label={`More ${r.n}`} onPress={() => put(r.n, r.q + 1)} />
        </Row>
      ))}
      {p.rows.length ? <Hint t={`Labels print with ${c.id}.`} /> : <Hint t="No samples picked." />}
    </Card>
  );
};
export const LabBlock: React.FC<P> = ({c}) => {
  const p = C.plan(c);
  return (
    <Card L="G" title="Lab and pickup" right={c.booked ? <Pill t="Booked (demo)" tone="ok" icon="Check" /> : null}>
      <Item icon="FlaskConical" tone="blu" title={C.LAB.n} sub={C.LAB.place} right={<Pill t="Default" />} />
      <KV k="Pickup" v={C.LAB.pickup} />
      <KV k="Cold chain" v={C.LAB.cold} />
      <KV k="Samples" v={`${p.rows.length} types · ${p.count}`} />
      <KV k="Turnaround" v={p.days} />
      <KV k="Estimated cost" v={`₹${p.cost.toLocaleString('en-IN')}`} />
      {p.later.map(t => (
        <KV key={t.n} k={`${t.n}, if positive`} v={`+₹${t.fee.toLocaleString('en-IN')}`} />
      ))}
      {c.booked || c.signed ? null : <Btn t="Book pickup" kind="dk" icon="Truck" disabled={!p.count} onPress={() => C.editCase(c.id, d => (d.booked = true))} />}
      <Hint t="Demo booking: nothing is sent to the lab yet." />
    </Card>
  );
};

/* ── H Review and send ── */
const Part: React.FC<{t: string; children: string}> = ({t, children}) => (
  <Col gap={2}>
    <T k="xs">{t}</T>
    <T k="s" c="ink2">
      {children}
    </T>
  </Col>
);
export const Report: React.FC<P> = ({c}) => {
  const x = C.summary(c);
  const done = C.SECTIONS.filter(([k]) => k !== 'H' && C.status(c)[k].done).length;
  return (
    <Card title="Field case report" sub={c.id} right={<Pill t={`${done} of 7`} tone={done === 7 ? 'ok' : 'amb'} />}>
      <T k="b">{`${x.r.farm} · ${x.r.shed}`}</T>
      <T k="s">{`${c.kyc.breed ?? x.r.breed} · ${c.kyc.age ?? '–'} · ${c.kyc.live ?? '–'} live · visited ${long(todayIso())}`}</T>
      {x.kpis.length ? (
        <Grid cols={2} wide={4}>
          {x.kpis.map(k => (
            <Stat key={k.k} label={k.n} value={k.v[k.v.length - 1].toFixed(k.d)} unit={k.u} sub={k.ref} tone="red" />
          ))}
        </Grid>
      ) : null}
      <Sep />
      <Part t="Clinical signs">{x.signs}</Part>
      {c.signs.length ? <Pictures list={c.signs} text={C.signText} /> : null}
      <Part t={`Post-mortem · ${c.birds} birds`}>{x.lesions}</Part>
      {c.lesions.length ? <Pictures list={c.lesions} text={f => C.lesionText(c, f)} /> : null}
      <Part t="Tentative diagnosis">{x.primary ? `${x.primary} (likely)${x.differ.length ? `. Possible: ${x.differ.join(', ')}` : ''}${x.out.length ? `. To rule out: ${x.out.join(', ')}` : ''}` : 'No primary diagnosis yet'}</Part>
      {c.reason ? <Part t="Reasoning">{c.reason}</Part> : null}
      <Part t="Plan">{x.plan}</Part>
      <Part t="Vet’s final opinion">{c.opinion || 'Not written yet'}</Part>
      {c.signed ? <Note tone="ok" t={`${D.VET.name} · signed ${c.signed} (demo) · ${D.VET.gps}`} /> : null}
    </Card>
  );
};
export const Opinion: React.FC<P> = ({c}) => {
  if (c.signed) {
    // The panel shows it in the report on the same page.
    return wide ? null : (
      <Card L="H" title="Final opinion">
        <T c="ink2">{c.opinion}</T>
      </Card>
    );
  }
  const put = (v: string) => C.editCase(c.id, d => (d.opinion = v.slice(0, 1500)));
  return (
    <Card L="H" title="Final opinion" sub="Your overall opinion, suggestions and next steps for the farmer.">
      <In v={c.opinion} onChange={put} multi max={1500} ph="Write your opinion here" name="Final opinion" />
      <Row between>
        <T k="xs">Goes into the signed report</T>
        <T k="xs">{`${c.opinion.length} / 1,500`}</T>
      </Row>
      <T k="xs">Insert</T>
      <Chips>
        {D.INSERTS.map(([t, text]) => (
          <Chip key={t} t={t} onPress={() => put(`${c.opinion.trim()}${c.opinion.trim() ? ' ' : ''}${text}`)} />
        ))}
      </Chips>
    </Card>
  );
};
export const Sign: React.FC<P> = ({c}) => {
  const stop = C.blockers(c);
  if (c.signed) {
    return (
      <Card title="Signed" tone="ok">
        <Note tone="ok" t={`Signed at ${c.signed} (demo). The report is locked.`} />
        {c.sent ? null : <Btn t="Take back signature and edit" icon="Unlock" onPress={() => C.unsign(c.id)} />}
      </Card>
    );
  }
  return (
    <Card L="H" title="Sign the report" sub="Sign inside the box">
      {stop.length ? (
        <Note t="Before you sign:">
          {stop.map(t => (
            <T key={t} k="s" c="amb">{`• ${t}`}</T>
          ))}
        </Note>
      ) : null}
      <SignPad v={c.mark} label="Signature box" onChange={v => C.editCase(c.id, d => (d.mark = v))} />
      <Row between>
        <Grow>
          <T k="b">{D.VET.name}</T>
          <T k="s">{`${D.VET.reg} · ${D.VET.gps}`}</T>
        </Grow>
        <Btn t="Clear" sm disabled={!c.mark} onPress={() => C.editCase(c.id, d => (d.mark = ''))} />
      </Row>
      <Check t={`I examined this flock on ${long(todayIso())} and this report is my own finding.`} on={c.agreed} onPress={() => C.editCase(c.id, d => (d.agreed = !d.agreed))} />
      <Btn t="Sign report" kind="pri" icon="PenLine" disabled={stop.length > 0 || !c.mark || !c.agreed} onPress={() => C.signCase(c.id)} />
    </Card>
  );
};
export const SendBlock: React.FC<P> = ({c}) => {
  const r = C.requestOf(c.req);
  const flip = (k: 'to' | 'channels' | 'shows', v: string) => C.setSend(c.id, {[k]: c[k].includes(v) ? c[k].filter(x => x !== v) : [...c[k], v]});
  if (!c.signed) {
    return <Empty icon="Lock" title="Sign the report first" t="A report can be sent only after you sign it." />;
  }
  return (
    <Card L="H" title="Send to farmer">
      <Item av={r.owner} title={r.owner} sub={`Owner · ${r.phone}`} tick on={c.to.includes('owner')} onPress={() => flip('to', 'owner')} />
      <Item av="R Kumar" title="R. Kumar" sub="Shed supervisor" tick on={c.to.includes('sup')} onPress={() => flip('to', 'sup')} />
      <T k="xs">Channel</T>
      <Chips>
        {C.CHANNELS.map(x => (
          <Chip key={x} t={x} on={c.channels.includes(x)} onPress={() => flip('channels', x)} />
        ))}
      </Chips>
      <T k="xs">Language</T>
      <Seg v={c.lang} opts={['English', 'తెలుగు', 'हिन्दी'].map(x => [x, x] as [string, string])} onChange={lang => C.setSend(c.id, {lang})} />
      <T k="xs">Farmer sees</T>
      <Grid cols={1} wide={2} gap={4}>
        {C.SHOWS.map(x => (
          <Check key={x} t={x} on={c.shows.includes(x)} onPress={() => flip('shows', x)} />
        ))}
      </Grid>
      {c.sent ? null : <Btn t="Send to farmer (demo)" kind="pri" icon="Send" disabled={!c.to.length || !c.channels.length} onPress={() => C.sendCase(c.id)} />}
    </Card>
  );
};
export const Sent: React.FC<P> = ({c}) => {
  const x = C.summary(c);
  return (
    <Col gap={12}>
      <Note tone="ok" t={`Marked as sent at ${c.sent ?? ''} (demo). Nothing has reached the farmer: sending needs the API.`} />
      <Card title="What the farmer will see" sub={`${c.channels.join(', ')} · ${c.lang}`}>
        <Panel>
          <T k="xs">{`Case report · ${c.id}`}</T>
          <T k="b">{`${x.r.farm}, ${x.r.shed}`}</T>
          <T k="s" c="ink2">{`Likely ${x.primary}.${x.differ.length ? ` Still possible: ${x.differ.join(', ')}.` : ''}`}</T>
          {x.kpis[0] ? <T k="s">{`${x.kpis[0].n}: ${x.kpis[0].v[x.kpis[0].v.length - 1]}${x.kpis[0].u} · ${x.kpis[0].ref}`}</T> : null}
          <T k="s" c="ink2">
            {c.opinion}
          </T>
        </Panel>
        <Chips>
          <Btn t="Share as text" sm icon="Share2" onPress={() => shareText(`${c.id}.txt`, C.reportText(c))} />
          {printPage ? <Btn t="Print or save PDF" sm icon="Printer" onPress={printPage} /> : null}
        </Chips>
      </Card>
    </Col>
  );
};

/* ── The first page ── */
export const CaseLists: React.FC<{onRequest: (id: string) => void; onCase: (id: string) => void}> = ({onRequest, onCase}) => {
  const {cases} = C.caseStore.use();
  const [tab, setTab] = useState('req');
  const [q, setQ] = useState('');
  const drafts = cases.filter(c => !c.signed);
  const signed = cases.filter(c => c.signed);
  const hit = (...t: string[]) => t.join(' ').toLowerCase().includes(q.toLowerCase());
  const past = useMore(D.PAST.filter(p => hit(p.farm, p.id, p.dx, p.shed)), 10);
  const row = (c: C.CaseDoc) => {
    const r = C.requestOf(c.req);
    const n = C.SECTIONS.filter(([k]) => k !== 'H' && C.status(c)[k].done).length;
    return (
      <Item key={c.id} icon="ClipboardList" tone={c.signed ? 'ok' : 'amb'} title={`${r.farm} · ${r.shed}`} sub={`${c.id} · ${c.started}`} right={<Pill t={c.sent ? 'Sent (demo)' : c.signed ? 'Signed' : `${n} of 7`} tone={c.signed ? 'ok' : 'amb'} />} onPress={() => onCase(c.id)}>
        {c.signed ? null : (
          <Row>
            <Bar v={(n / 7) * 100} tone="ok" />
          </Row>
        )}
      </Item>
    );
  };
  const reqs = D.REQUESTS.filter(r => hit(r.farm, r.shed, r.owner, r.text));
  return (
    <Col gap={12}>
      <Seg
        v={tab}
        opts={[
          ['req', `Requests ${D.REQUESTS.length}`],
          ['draft', `Drafts ${drafts.length}`],
          ['signed', `Signed ${signed.length + D.PAST.length}`],
        ]}
        onChange={setTab}
      />
      <SearchIn v={q} onChange={setQ} ph="Search farm, owner or report" />
      {tab === 'req' ? (
        <Grid cols={1} wide={3} gap={12}>
          {reqs.map(r => (
            <Item key={r.id} title={r.farm} sub={`${r.shed} · ${r.type} · ${r.unit === 'wk' ? `${r.age} wk` : `day ${r.age}`}`} right={<Pill t={r.urgent ? 'Urgent' : 'Routine'} tone={r.urgent ? 'red' : 'gry'} />} onPress={() => onRequest(r.id)}>
              <T k="s" c="ink2">
                {r.text}
              </T>
              <Row between>
                <Pill t={r.flag} tone="red" />
                <Row gap={4}>
                  <T k="s">{`${r.km} km · ${r.visit}`}</T>
                  <Icon n="ChevronRight" size={16} c="mut" />
                </Row>
              </Row>
            </Item>
          ))}
        </Grid>
      ) : tab === 'draft' ? (
        <Grid cols={1} wide={2} gap={12}>
          {drafts.filter(c => hit(c.id, C.requestOf(c.req).farm)).map(row)}
        </Grid>
      ) : (
        <Grid cols={1} wide={2} gap={12}>
          {signed.filter(c => hit(c.id, C.requestOf(c.req).farm)).map(row)}
          {past.shown.map(p => (
            <Item key={p.id} icon="FileText" title={`${p.farm} · ${p.shed}`} sub={`${p.id} · ${p.dx} · ${p.date}`} right={<Pill t={p.read ? 'Read' : 'Sent'} tone={p.read ? 'ok' : 'blu'} />} />
          ))}
        </Grid>
      )}
      {(tab === 'req' && !reqs.length) || (tab === 'draft' && !drafts.some(c => hit(c.id, C.requestOf(c.req).farm))) ? <Empty icon="FolderOpen" title={q ? 'Nothing found' : 'No drafts'} t={q ? 'Try another farm or report number.' : 'Open a request to start a case report.'} /> : null}
    </Col>
  );
};
