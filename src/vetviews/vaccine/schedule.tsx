import React, {useEffect, useMemo, useState} from 'react';
import {dayDate, daysBetween, todayIso} from '../../vetcore/dates';
import {CATALOG, careFor, doseFor, PROMOTED, type Read, readSchedule, ROUTES, searchVax, templates, vax} from '../../vetcore/vaccine/catalog';
import * as V from '../../vetcore/vaccine/store';
import type {Row as VRow} from '../../vetcore/vaccine/store';
import {Btn, Busy, Card, Check, Chip, Chips, Col, Dt, Empty, Fix, Grid, Grow, Hint, In, Item, KV, Note, Num, Panel, Pill, Row, SearchIn, Seg, Sel, Sheet, T, wide} from '../../vetkit';
import {VET} from '../../vetcore/cases/sample';
import {pickText, printPage, say, shareText} from '../../vetkit/platform';
import type {S} from './flock';


/* ── Bring in the farmer's schedule ── */
const MATCH = {Matched: 'ok', Check: 'amb', 'Not matched': 'red'} as const;
export const ImportSheet: React.FC<S & {open: boolean; onClose: () => void}> = ({s, open, onClose}) => {
  const chat = V.REQUESTS.find(r => r.id === s.link?.id)?.chat;
  const [src, setSrc] = useState(chat ? 'chat' : 'paste');
  const [text, setText] = useState('');
  const [reads, setReads] = useState<Read[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [mode, setMode] = useState<'replace' | 'add'>('replace');
  const read = (t: string) => {
    const got = readSchedule(t);
    setErr(got.length ? '' : 'No vaccination lines were recognised. Add them by hand or try another source.');
    setReads(got.length ? got : null);
  };
  const close = () => {
    setReads(null);
    setErr('');
    onClose();
  };
  const set = (i: number, p: Partial<Read>) => setReads(l => (l ? l.map((x, n) => (n === i ? {...x, ...p} : x)) : l));
  const count = (m: Read['match']) => reads?.filter(r => r.match === m).length ?? 0;
  const ready = reads?.filter(r => r.id && r.age !== null).length ?? 0;
  const pick = pickText;
  return (
    <Sheet
      open={open}
      big
      title={reads ? 'Check the farmer’s schedule' : 'Import farmer’s schedule'}
      sub={reads ? 'Step 2 of 2' : 'Step 1 of 2'}
      onClose={close}
      footer={
        reads ? (
          <Row>
            <Btn t="Back" full onPress={() => setReads(null)} />
            <Btn
              t={`Import ${ready} vaccines`}
              kind="pri"
              full
              disabled={!ready}
              onPress={() => {
                V.importRows(s.id, reads, s.rows.length ? mode : 'replace');
                close();
              }}
            />
          </Row>
        ) : src === 'paste' ? (
          <Btn t="Read schedule" kind="pri" disabled={!text.trim()} onPress={() => read(text)} />
        ) : undefined
      }>
      {!reads ? (
        <>
          <Seg
            v={src}
            opts={[
              ['chat', 'Chat'],
              ['photo', 'Photo / PDF'],
              ['paste', 'Paste'],
            ]}
            onChange={v => {
              setSrc(v);
              setErr('');
            }}
          />
          {err ? <Note tone="red" t={err} /> : null}
          {src === 'chat' ? (
            chat ? (
              <Panel title={s.kyc.owner} right={<T k="xs">Sample chat</T>}>
                <T k="s" c="ink2">
                  {chat}
                </T>
                <Btn t="Use this message" kind="dk" sm onPress={() => read(chat)} />
              </Panel>
            ) : (
              <Empty icon="MessageCircle" title="No chat linked" t="Link a request, or paste the schedule." />
            )
          ) : src === 'photo' ? (
            busy ? (
              <Busy t="Reading the photo" />
            ) : (
              <>
                <Note tone="blu" t="Photos and PDFs will be read when the API is connected. This button shows the result with a sample photo." />
                <Btn
                  t="Read sample hatchery card"
                  kind="dk"
                  icon="Camera"
                  onPress={() => {
                    setBusy(true);
                    setTimeout(() => {
                      setBusy(false);
                      read(V.FARMER_TEXT);
                    }, 900);
                  }}
                />
                {pick ? (
                  <Btn
                    t="Choose a CSV or text file"
                    icon="Upload"
                    onPress={() => {
                      pick('.csv,.txt').then(f => f && read(f.text));
                    }}
                  />
                ) : null}
              </>
            )
          ) : (
            <>
              <In label="Paste the farmer’s message" v={text} onChange={setText} multi ph={'5th day - RD + IB eye drop\n12th day - Gumboro in water'} />
              <Hint t="One vaccine per line works best. Days, weeks and local names such as Ranikhet, RD, Gumboro and Lasota are understood." />
              <Row>
                <Chip t="Fill sample text" onPress={() => setText(V.FARMER_TEXT)} />
              </Row>
            </>
          )}
        </>
      ) : (
        <>
          <Row wrap gap={6}>
            <Pill t={`${count('Matched')} ready`} tone="ok" />
            {count('Check') ? <Pill t={`${count('Check')} to check`} tone="amb" /> : null}
            {count('Not matched') ? <Pill t={`${count('Not matched')} needs a vaccine`} tone="red" /> : null}
          </Row>
          {reads.map((r, i) => (
            <Panel key={i}>
              <Row between top>
                <Grow>
                  <T k="b">{r.text}</T>
                </Grow>
                <Pill t={r.match} tone={MATCH[r.match]} />
              </Row>
              <Row top>
                <Fix w={76}>
                  <Num label="Age (d)" v={r.age} onChange={age => set(i, {age: age === null ? null : Math.round(age)})} />
                </Fix>
                <Grow>
                  <Sel label="Vaccine" v={r.id} ph="Pick a vaccine" opts={CATALOG.map(x => [x.id, x.n] as [string, string])} onChange={id => set(i, {id, route: vax(id).route, match: 'Matched'})} />
                </Grow>
              </Row>
              <Sel label="Route" v={r.route} opts={ROUTES.map(x => [x, x] as [string, string])} onChange={route => set(i, {route})} />
              <Row>
                <Btn t="Leave out" sm onPress={() => setReads(l => (l && l.length > 1 ? l.filter((_, n) => n !== i) : null))} />
              </Row>
            </Panel>
          ))}
          <Hint t="Lines without a vaccine or age are left out." />
          {s.rows.length ? (
            <>
              <T k="h3">{`Current schedule has ${s.rows.length} vaccines`}</T>
              <Item title="Replace it" sub="Use only the farmer’s schedule" radio on={mode === 'replace'} onPress={() => setMode('replace')} />
              <Item title="Add to it" sub="Skip lines already in the schedule" radio on={mode === 'add'} onPress={() => setMode('add')} />
            </>
          ) : null}
        </>
      )}
    </Sheet>
  );
};
const TemplateSheet: React.FC<S & {open: boolean; onClose: () => void}> = ({s, open, onClose}) => (
  <Sheet open={open} title="Ready-made schedule" sub={`For ${s.flock.breed}, ${s.flock.kind.toLowerCase()}. ${s.rows.length ? 'It replaces the current vaccines.' : ''}`} onClose={onClose}>
    {templates(s.flock.kind).map(t => (
      <Item
        key={t.id}
        icon="Syringe"
        title={t.n}
        sub={`${t.t} ${t.rows.length} vaccines, day ${t.rows[0][0]} to ${t.rows[t.rows.length - 1][0]}.`}
        onPress={() => {
          V.applyTemplate(s.id, t.id);
          onClose();
        }}
      />
    ))}
    <Hint t="Sample programs. The vet checks every line before approval." />
  </Sheet>
);

/* ── Add and edit ── */
const AddSheet: React.FC<S & {open: boolean; onClose: () => void}> = ({s, open, onClose}) => {
  const [q, setQ] = useState('');
  const list = searchVax(q);
  const ads = q ? PROMOTED.filter(p => list.some(x => x.id === p.id)).slice(0, 2) : PROMOTED.slice(0, 2);
  const take = (id: string, brand: string) => {
    V.addVax(s.id, id, brand);
    say(`${vax(id).short} added`);
    setQ('');
    onClose();
  };
  return (
    <Sheet open={open} big title="Add vaccine" sub={`Schedule · ${s.flock.shed}`} onClose={onClose}>
      <SearchIn v={q} onChange={setQ} ph="Disease, strain or brand" />
      {ads.map(p => (
        <Item key={p.id + p.brand} icon="Package" tone="amb" title={vax(p.id).short} sub={`${p.brand} · ${p.offer}`} right={<Pill t="Promoted" tone="amb" />} onPress={() => take(p.id, p.brand)} />
      ))}
      {list.map(x => (
        <Item key={x.id} flat icon="Syringe" title={x.n} sub={`${x.dis.join(', ')} · ${x.live ? 'Live' : 'Inactivated'} · ${x.brands.length} ${x.brands.length === 1 ? 'brand' : 'brands'}`} onPress={() => take(x.id, 'Any')} />
      ))}
      {list.length ? <Hint t="Sample catalogue and offers." /> : <Empty icon="Search" title="No vaccine found" t="Try a disease such as Ranikhet or Gumboro." />}
    </Sheet>
  );
};
const EditSheet: React.FC<S & {row: VRow; onClose: () => void}> = ({s, row, onClose}) => {
  const [d, setD] = useState<VRow>({...row});
  const [sure, setSure] = useState(false);
  const x = vax(d.vax);
  const set = (p: Partial<VRow>) => setD({...d, ...p});
  return (
    <Sheet
      open
      big
      title="Edit vaccine"
      sub={`${V.ageText(d.age)} · ${dayDate(V.dateOf(s, d.age))}`}
      onClose={onClose}
      footer={
        <Row>
          <Btn
            t={sure ? 'Tap again to delete' : 'Delete'}
            kind="red"
            full
            onPress={() => {
              if (!sure) {
                setSure(true);
                return;
              }
              V.dropRow(s.id, row.id);
              onClose();
            }}
          />
          <Btn
            t="Save changes"
            kind="pri"
            full
            onPress={() => {
              V.setRow(s.id, row.id, d);
              onClose();
            }}
          />
        </Row>
      }>
      <Sel label="Vaccine" v={d.vax} opts={CATALOG.map(c => [c.id, c.n] as [string, string])} onChange={id => set({vax: id, route: vax(id).route, dose: vax(id).dose, brand: 'Any', care: careFor(vax(id).route)})} />
      <Row wrap gap={6}>
        <Pill t={x.dis.join(', ')} tone="blu" />
        <Pill t={x.live ? 'Live' : 'Inactivated'} />
      </Row>
      {d.farmer ? <Note tone="gry" t={`Farmer wrote: “${d.farmer}”`} /> : null}
      <Sel label="Brand" v={d.brand} opts={[...new Set(['Any', d.brand, ...x.brands])].map(b => [b, PROMOTED.some(p => p.id === x.id && p.brand === b) ? `${b} (Promoted)` : b] as [string, string])} onChange={brand => set({brand})} />
      <Sel label="Route" v={d.route} opts={ROUTES.map(r => [r, r] as [string, string])} onChange={route => set({route, dose: doseFor(route, x.live), care: careFor(route)})} />
      {d.route !== x.route ? <Note t={`Usual route is ${x.route.toLowerCase()}. Check the label before using another route.`} /> : null}
      <Grid cols={2}>
        <Num label="Age (days)" v={d.age} onChange={v => set({age: Math.max(0, Math.round(v ?? d.age))})} />
        <Dt label="Date" v={V.dateOf(s, d.age)} onChange={v => set({age: Math.max(0, daysBetween(s.flock.placed, v) + s.flock.chickAge)})} />
      </Grid>
      <In label="Dose per bird" v={d.dose} onChange={dose => set({dose})} />
      <T k="h3">Supportive care</T>
      {careFor(d.route).map(([t, when]) => (
        <Check key={t} t={t} sub={when} on={d.care.some(c => c[0] === t)} onPress={() => set({care: d.care.some(c => c[0] === t) ? d.care.filter(c => c[0] !== t) : [...d.care, [t, when]]})} />
      ))}
    </Sheet>
  );
};

const RowCard: React.FC<S & {r: VRow; swap: string | null; setSwap: (id: string | null) => void; onEdit: () => void}> = ({s, r, swap, setSwap, onEdit}) => {
  const [care, setCare] = useState(false);
  const x = vax(r.vax);
  const st = V.stateOf(s, r);
  const date = V.dateOf(s, r.age);
  return (
    <Card dash={!!swap && swap !== r.id && !r.given} tone={swap === r.id ? 'blu' : undefined} gap={10}>
      <Row gap={12} top>
        <Fix w={62}>
          <T k="b">{V.ageText(r.age)}</T>
          <T k="xs">{dayDate(date)}</T>
        </Fix>
        <Grow gap={6}>
          <T k="b">{x.n}</T>
          <Row wrap gap={5}>
            <Pill t={st.t} tone={st.tone} />
            <Pill t={x.dis.join(', ')} tone="blu" />
            {r.farmer ? <Pill t="From farmer" tone="amb" /> : null}
            {r.ai ? <Pill t="Suggested" tone="blu" icon="Bot" /> : null}
          </Row>
          <T k="s">{`${r.route} · ${r.dose} · ${V.vials(s.flock.birds)} vials${r.brand === 'Any' ? '' : ` · ${r.brand}`}`}</T>
          {r.farmer ? <T k="s">{`Farmer wrote: “${r.farmer}”`}</T> : null}
          {r.ai ? <T k="s">{r.ai}</T> : null}
          {r.given ? <T k="s">{`Given ${dayDate(r.given)}`}</T> : null}
        </Grow>
      </Row>
      {care ? (
        <Panel title="Supportive care">
          {r.care.map(([t, when]) => (
            <KV key={t} k={t} v={<T k="s" c="ink2" right>{when}</T>} />
          ))}
          {r.care.length ? null : <Hint t="None added." />}
        </Panel>
      ) : null}
      {swap && swap !== r.id ? (
        r.given ? null : (
          <Btn
            t="Swap with this one"
            sm
            kind="dk"
            icon="ArrowLeftRight"
            onPress={() => {
              V.swap(s.id, swap, r.id);
              setSwap(null);
            }}
          />
        )
      ) : (
        <Chips>
          {r.given ? (
            <Chip t="Undo given" onPress={() => V.setRow(s.id, r.id, {given: undefined})} />
          ) : st.k === 'Upcoming' ? null : (
            <Btn t="Record given" sm kind="dk" icon="Check" onPress={() => V.setRow(s.id, r.id, {given: todayIso()})} />
          )}
          <Chip t="Edit" onPress={onEdit} />
          <Chip t="Care" on={care} onPress={() => setCare(!care)} />
          {r.given ? null : <Chip t="Swap" onPress={() => setSwap(r.id)} />}
        </Chips>
      )}
    </Card>
  );
};

const Clash: React.FC<S> = ({s}) => {
  const [why, setWhy] = useState('');
  const c = V.clashes(s);
  if (!c.length) {
    return null;
  }
  if (s.clashOk) {
    return <Note tone="gry" t={`Close live vaccines kept. Reason: ${s.clashOk}`} />;
  }
  return (
    <Note t={`Two live vaccines within 7 days: ${c.map(([a, b]) => `${V.ageText(a.age)} and ${V.ageText(b.age)}`).join('; ')}. Keep with a reason, or move one.`}>
      <In v={why} onChange={setWhy} ph="Reason to keep them" name="Reason to keep them" />
      <Row>
        <Btn t="Keep with reason" sm disabled={!why.trim()} onPress={() => V.edit(s.id, x => (x.clashOk = why.trim()))} />
      </Row>
    </Note>
  );
};

export const Timeline: React.FC<S> = ({s}) => {
  const [f, setF] = useState('all');
  const [sheet, setSheet] = useState('');
  const [swap, setSwap] = useState<string | null>(null);
  const [edit, setEdit] = useState<string | null>(null);
  const n = V.counts(s);
  const sheets = (
    <>
      <ImportSheet s={s} open={sheet === 'import'} onClose={() => setSheet('')} />
      <TemplateSheet s={s} open={sheet === 'template'} onClose={() => setSheet('')} />
      <AddSheet s={s} open={sheet === 'add'} onClose={() => setSheet('')} />
    </>
  );
  const chat = V.REQUESTS.some(r => r.id === s.link?.id);
  const ways = (
    <Grid cols={1} wide={3}>
      <Item icon="MessageCircle" tone="amb" title="Farmer’s schedule" sub={chat ? 'One schedule in the chat of this request' : 'Photo, PDF or pasted text'} on={chat} onPress={() => setSheet('import')} />
      <Item icon="ClipboardList" tone="ok" title="Ready-made schedule" sub="FarmX standard, high challenge, minimum" onPress={() => setSheet('template')} />
      <Item icon="Plus" title="Add one by one" sub="Search by disease, strain or brand" onPress={() => setSheet('add')} />
    </Grid>
  );
  if (!s.rows.length) {
    return (
      <Card title="No vaccines yet" sub={`Start from a ready-made ${s.flock.breed} schedule, bring in the one the farmer sent, or add vaccines one by one.`}>
        {ways}
        {sheets}
      </Card>
    );
  }
  const list = s.rows.filter(r => {
    const k = V.stateOf(s, r).k;
    return f === 'all' || (f === 'up' ? k === 'Upcoming' || k === 'Today' : f === 'late' ? k === 'Overdue' : k === 'Given');
  });
  const stages = [...new Set(list.map(r => V.stage(r.age, s.flock.kind)))];
  const from = s.rows.find(r => r.id === swap);
  const editing = s.rows.find(r => r.id === edit);
  return (
    <Col gap={12}>
      {from ? (
        <Note tone="blu" icon="ArrowLeftRight" t={`Choose the vaccine to swap dates with ${vax(from.vax).short}, ${V.ageText(from.age)}.`}>
          <Row>
            <Btn t="Cancel swap" sm onPress={() => setSwap(null)} />
          </Row>
        </Note>
      ) : (
        <Chips>
          <Btn t="Add vaccine" sm kind="dk" icon="Plus" onPress={() => setSheet('add')} />
          <Btn t="Import" sm icon="Upload" onPress={() => setSheet('import')} />
          <Btn t="Ready-made" sm onPress={() => setSheet('template')} />
        </Chips>
      )}
      {s.from ? <Hint t={`Started from ${s.from}.`} /> : null}
      <Clash s={s} />
      <Chips>
        <Chip t={`All ${s.rows.length}`} on={f === 'all'} onPress={() => setF('all')} />
        <Chip t={`Upcoming ${n.Upcoming + n.Today}`} on={f === 'up'} onPress={() => setF('up')} />
        <Chip t={`Overdue ${n.Overdue}`} on={f === 'late'} onPress={() => setF('late')} />
        <Chip t={`Done ${n.Given}`} on={f === 'done'} onPress={() => setF('done')} />
      </Chips>
      {stages.map(g => (
        <Col key={g} gap={10}>
          <T k="h3">{g}</T>
          <Grid cols={1} wide={2} gap={12}>
            {list
              .filter(r => V.stage(r.age, s.flock.kind) === g)
              .map(r => (
                <RowCard key={r.id} s={s} r={r} swap={swap} setSwap={setSwap} onEdit={() => setEdit(r.id)} />
              ))}
          </Grid>
        </Col>
      ))}
      {list.length ? null : <Empty icon="Syringe" title="Nothing here" t="No vaccine is in this state." />}
      {sheets}
      {editing ? <EditSheet key={editing.id} s={s} row={editing} onClose={() => setEdit(null)} /> : null}
    </Col>
  );
};

/* ── Review of lab results ── */
export const Review: React.FC<S> = ({s}) => {
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [gone, setGone] = useState<string[]>([]);
  const tips = V.tips(s).filter(t => !gone.includes(t.id));
  const analyse = () => {
    setState('busy');
    setTimeout(() => setState('done'), 900);
  };
  return (
    <Col gap={12}>
      <Row wrap gap={6}>
        <Pill t="Decision support · advisory" tone="blu" />
        <Pill t="Sample reports" tone="amb" />
      </Row>
      <Grid cols={1} wide={2} gap={12}>
        <Card L="F" title="Reports" sub="Photo, scan or PDF">
          <Item flat icon="FileText" title="Serology, day 10" sub="Present flock · sample file" />
          <Item flat icon="Image" title="Necropsy photo" sub="Previous flock · sample file" />
          <Hint t="Adding your own reports starts working when the API is connected." />
        </Card>
        <Card L="G" title="Serology titres" sub="CV above 35% means uneven">
          {V.TITRES.map(t => {
            const [note, k] = V.titreNote(t);
            return <Item key={t.flock + t.test} flat title={`${t.test} · ${t.age} d`} sub={`${t.flock} flock · ${t.mean} · CV ${t.cv}%`} right={<Pill t={note} tone={k} />} />;
          })}
        </Card>
      </Grid>
      {state === 'busy' ? (
        <Busy t="Comparing the titres with the schedule" />
      ) : state === 'idle' ? (
        <Btn t="Analyse and suggest" kind="pri" icon="Zap" disabled={!s.rows.length} onPress={analyse} />
      ) : (
        <>
          <Card dash>
            <T k="b">What the sample review found</T>
            <T k="s" c="ink2">
              Maternal IBD titres are low and uneven (CV 41%), and the previous flock broke with IBD at day 26. A day-22 booster leaves a gap.
            </T>
          </Card>
          {tips.map(t => (
            <Card key={t.id}>
              <Row between>
                <Pill t={t.kind} tone={t.kind === 'Remove' ? 'red' : t.kind === 'Add' ? 'ok' : 'blu'} />
                <T k="xs">{`${t.level} confidence`}</T>
              </Row>
              <T k="b">{t.t}</T>
              <T k="s">{t.why}</T>
              <Chips>
                <Btn t="Apply" sm kind="dk" icon="Check" onPress={t.apply} />
                <Btn t="Dismiss" sm onPress={() => setGone([...gone, t.id])} />
              </Chips>
            </Card>
          ))}
          {tips.length ? null : <Empty icon="CheckCircle2" title="No more suggestions" t="Applied changes are marked in the schedule." />}
        </>
      )}
      {s.rows.length ? null : <Hint t="Add vaccines to the schedule first." />}
      <Hint t="Suggestions support, and do not replace, the veterinarian’s judgement." />
    </Col>
  );
};

/* ── Approve, issue, share ── */
const METHODS = [
  ['Face', 'ScanFace', 'Face ID / unlock'],
  ['Fingerprint', 'Fingerprint', 'Sensor'],
  ['OTP', 'Smartphone', 'SMS to mobile'],
] as const;
const newCode = () => String(100000 + Math.floor(Math.random() * 900000));
const useSeconds = (on: boolean) => {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!on) {
      return undefined;
    }
    setN(0);
    const t = setInterval(() => setN(x => x + 1), 1000);
    return () => clearInterval(t);
  }, [on]);
  return {n, reset: () => setN(0)};
};
export const ApproveSheet: React.FC<S & {onClose: () => void}> = ({s, onClose}) => {
  const [ok, setOk] = useState(false);
  const [how, setHow] = useState<V.Approval['method']>('OTP');
  const [stage, setStage] = useState<'pick' | 'wait' | 'code'>('pick');
  const [code, setCode] = useState('');
  const [typed, setTyped] = useState('');
  const [tries, setTries] = useState(3);
  const [err, setErr] = useState('');
  const time = useSeconds(stage === 'code');
  const left = Math.max(0, 300 - time.n);
  const sid = useMemo(() => V.scheduleId(s), [s]);
  const finish = () => {
    V.approve(s.id, how);
    onClose();
  };
  const send = () => {
    setCode(newCode());
    setTyped('');
    setTries(3);
    setErr('');
    time.reset();
    setStage('code');
  };
  const check = () => {
    if (!left) {
      setErr('The code has expired. Send a new one.');
    } else if (typed === code) {
      finish();
    } else {
      const n = tries - 1;
      setTries(n);
      setTyped('');
      setErr(n ? `That code is not right. ${n} ${n === 1 ? 'try' : 'tries'} left.` : 'No tries left. Send a new code.');
    }
  };
  return (
    <Sheet
      open
      title="E-approve schedule"
      sub={`${s.kyc.farm} · ${s.flock.shed}`}
      onClose={onClose}
      footer={
        stage === 'pick' ? (
          <Btn t={how === 'OTP' ? 'Send code (demo)' : 'Verify and approve'} kind="pri" disabled={!ok} onPress={() => (how === 'OTP' ? send() : setStage('wait'))} />
        ) : stage === 'code' ? (
          <Btn t="Verify and approve" kind="pri" disabled={typed.length !== 6 || !tries} onPress={check} />
        ) : (
          <Row>
            <Btn t="Use OTP" full onPress={() => {
                setHow('OTP');
                send();
              }} />
            <Btn t={`Simulate ${how.toLowerCase()}`} kind="pri" full onPress={finish} />
          </Row>
        )
      }>
      {stage === 'pick' ? (
        <>
          <Item flat av="P Rama" title={VET.name} sub={`${VET.degree} · ${VET.reg}`} right={<Pill t="Verified" tone="ok" />} />
          <KV k="Vaccines" v={`${s.rows.length} · ${s.flock.breed}`} />
          <KV k="Schedule ID" v={sid} />
          <KV k="Linked to" v={s.link?.id ?? 'No request'} />
          <Check t="I have reviewed this schedule for this flock and approve it." on={ok} onPress={() => setOk(!ok)} />
          <T k="h3">Confirm it’s you</T>
          {METHODS.map(([k, icon, sub]) => (
            <Item key={k} icon={icon} title={k} sub={sub} radio on={how === k} onPress={() => setHow(k)} />
          ))}
          <Hint t="Demo approval. Any later change to the schedule removes it." />
        </>
      ) : stage === 'wait' ? (
        <Empty icon={how === 'Face' ? 'ScanFace' : 'Fingerprint'} title={how === 'Face' ? 'Look at your phone' : 'Touch the sensor'} t={`Approving ${s.rows.length} vaccines · Schedule ID ${sid}. The real ${how.toLowerCase()} check comes with the API, so this step is simulated.`} />
      ) : (
        <>
          <Note tone="blu" t={`Demo: no SMS is sent. The code for ${VET.phone} is ${code}.`} />
          <In label="6-digit code" v={typed} onChange={v => setTyped(v.replace(/\D/g, ''))} max={6} ph="••••••" />
          {err ? <Note tone="red" t={err} /> : null}
          <Row between>
            <T k="s">{left ? `Expires in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Code expired'}</T>
            {time.n < 30 ? <T k="s">{`Resend in ${30 - time.n} s`}</T> : <Btn t="Send again" sm onPress={send} />}
          </Row>
        </>
      )}
    </Sheet>
  );
};
export const IssueSheet: React.FC<S & {onClose: () => void}> = ({s, onClose}) => {
  const ways: [string, string][] = [...(s.link ? [[`Attach to ${s.link.id}`, `${s.link.kind} shows the schedule`] as [string, string]] : []), [`FarmX app · ${s.kyc.owner || 'farmer'}`, 'Reminders 1 day before each vaccine'], [`WhatsApp · ${s.kyc.mobile || 'no number'}`, 'Upcoming vaccines as text']];
  const [on, setOn] = useState(ways.map(w => w[0]));
  return (
    <Sheet
      open
      title="Issue to farm"
      sub={`${s.kyc.farm} · approved`}
      onClose={onClose}
      footer={
        <Btn
          t={`Issue to ${on.length} ${on.length === 1 ? 'place' : 'places'} (demo)`}
          kind="pri"
          disabled={!on.length}
          onPress={() => {
            V.issue(s.id);
            say('Marked as issued (demo). Nothing was sent.');
            onClose();
          }}
        />
      }>
      {ways.map(([t, sub]) => (
        <Item key={t} title={t} sub={sub} tick on={on.includes(t)} onPress={() => setOn(on.includes(t) ? on.filter(x => x !== t) : [...on, t])} />
      ))}
      <Panel title="Message">
        <T k="s" c="ink2">
          {V.shareBody(s)}
        </T>
      </Panel>
    </Sheet>
  );
};
export const ShareSheet: React.FC<S & {onClose: () => void}> = ({s, onClose}) => {
  const name = `FarmX_vaccination_${s.flock.shed.replace(/\W+/g, '')}`;
  return (
    <Sheet open title="Share schedule" sub={s.kyc.farm} onClose={onClose}>
      <Chips>
        <Btn t={wide ? 'Save as text' : 'Share as text'} sm kind="dk" icon="Share2" onPress={() => shareText(`${name}.txt`, V.shareBody(s))} />
        <Btn t="CSV for Excel" sm icon="Download" onPress={() => shareText(`${name}.csv`, V.csv(s))} />
        {printPage ? <Btn t="Print or save PDF" sm icon="Printer" onPress={printPage} /> : null}
      </Chips>
      <Panel title="Preview">
        <T k="s" c="ink2">
          {V.shareBody(s)}
        </T>
      </Panel>
      {wide ? null : <Hint t="PDF comes with the API." />}
    </Sheet>
  );
};
/** Approve, issue and share: a bar under the schedule. */
export const Actions: React.FC<S> = ({s}) => {
  const [open, setOpen] = useState('');
  const close = () => setOpen('');
  return (
    <>
      <Row>
        <Btn t="Share" icon="Share2" full disabled={!s.rows.length} onPress={() => setOpen('share')} />
        {s.approval ? <Btn t={s.issued ? 'Issued (demo)' : 'Issue to farm'} icon={s.issued ? 'Check' : 'Send'} kind="pri" full onPress={() => setOpen('issue')} /> : <Btn t="E-approve" icon="ShieldCheck" kind="pri" full disabled={!s.rows.length} onPress={() => setOpen('approve')} />}
      </Row>
      {open === 'approve' ? <ApproveSheet s={s} onClose={close} /> : null}
      {open === 'issue' ? <IssueSheet s={s} onClose={close} /> : null}
      {open === 'share' ? <ShareSheet s={s} onClose={close} /> : null}
    </>
  );
};
