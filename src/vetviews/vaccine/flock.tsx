import React, {useState} from 'react';
import {VET} from '../../vetcore/cases/sample';
import {long, short} from '../../vetcore/dates';
import {BREEDS, KINDS} from '../../vetcore/vaccine/catalog';
import * as V from '../../vetcore/vaccine/store';
import type {Schedule} from '../../vetcore/vaccine/store';
import {Btn, Card, Chip, Chips, Col, Dt, Empty, Grid, Hint, In, Item, KV, Note, Num, Panel, Pill, Row, SearchIn, Seg, Sel, Sheet, Stat, T} from '../../vetkit';
import {say} from '../../vetkit/platform';
import {useMore} from '../charts';

export type S = {s: Schedule};
export const refText = (s: Schedule) => (s.link ? `${s.link.id} · ${s.link.kind}` : 'No request linked');

/* ── First page ── */
export const LinkSheet: React.FC<{open: boolean; onClose: () => void; onOpen: (id: string) => void}> = ({open, onClose, onOpen}) => {
  const [kind, setKind] = useState('Visit request');
  const [q, setQ] = useState('');
  const [at, setAt] = useState('');
  const [farm, setFarm] = useState('');
  const [place, setPlace] = useState('');
  const isNew = kind === 'new';
  const list = V.waiting().filter(r => r.kind === kind && `${r.kyc.farm} ${r.kyc.owner} ${r.id}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Sheet
      open={open}
      title="Link this schedule"
      sub="Linking attaches the farm KYC, flock and placement to the schedule."
      onClose={onClose}
      footer={
        <Btn
          t={isNew ? 'Start schedule' : 'Attach KYC and continue'}
          kind="pri"
          disabled={isNew ? !farm.trim() : !list.some(r => r.id === at)}
          onPress={() => {
            onClose();
            onOpen(isNew ? V.startNew(farm.trim(), place.trim()) : V.start(at));
          }}
        />
      }>
      <Seg
        v={kind}
        opts={[
          ['Visit request', 'Visit request'],
          ['Case report', 'Case report'],
          ['new', 'New farm'],
        ]}
        onChange={setKind}
      />
      {isNew ? (
        <>
          <In label="Farm name" v={farm} onChange={setFarm} />
          <In label="Place" v={place} onChange={setPlace} />
          <Note t="New farm: no KYC on file. The farmer completes KYC in the FarmX app." />
        </>
      ) : (
        <>
          <SearchIn v={q} onChange={setQ} ph="Search farm, owner or request ID" />
          {list.map(r => (
            <Item key={r.id} av={r.kyc.farm} title={r.kyc.farm} sub={`${r.id} · ${r.why} · ${r.when}`} radio on={at === r.id} onPress={() => setAt(r.id)} />
          ))}
          {list.length ? <Hint t="Only open requests without an approved schedule are listed." /> : <Empty icon="FolderOpen" title="Nothing to link" t="No open request matches." />}
        </>
      )}
    </Sheet>
  );
};
export const Inbox: React.FC<{onOpen: (id: string) => void}> = ({onOpen}) => {
  V.vaxStore.use();
  const [link, setLink] = useState(false);
  const due = V.dueSoon();
  const late = due.filter(x => x.n < 0);
  const today = due.filter(x => x.n === 0);
  const [show, setShow] = useState('');
  const rows = show === 'late' ? late : show === 'today' ? today : due;
  const more = useMore(rows, 6);
  const drafts = V.drafts();
  return (
    <Col gap={14}>
      <Grid cols={2} wide={4}>
        <Stat label="Due today" value={String(today.length)} tone={today.length ? 'amb' : undefined} />
        <Stat label="Overdue" value={String(late.length)} tone={late.length ? 'red' : undefined} />
        <Stat label="To approve" value={String(drafts.length)} />
        <Stat label="Next 7 days" value={String(due.length - late.length)} />
      </Grid>
      <Btn t="New schedule" kind="pri" icon="Plus" onPress={() => setLink(true)} />
      <T k="h2">Needs a schedule</T>
      <Grid cols={1} wide={3}>
        {V.waiting().map(r => (
          <Item key={r.id} av={r.kyc.farm} title={r.kyc.farm} sub={`${r.id} · ${r.why} · ${r.when}`} onPress={() => onOpen(V.start(r.id))}>
            <Row>
              <Pill t={r.note} tone="blu" icon="MessageCircle" />
            </Row>
          </Item>
        ))}
      </Grid>
      {V.waiting().length ? null : <Empty icon="CheckCircle2" title="All requests have a schedule" t="New requests appear here." />}
      <Row between>
        <T k="h2">Due vaccines</T>
        <Pill t={String(rows.length)} />
      </Row>
      <Chips>
        <Chip t="All" on={!show} onPress={() => setShow('')} />
        <Chip t={`Overdue ${late.length}`} on={show === 'late'} onPress={() => setShow('late')} />
        <Chip t={`Today ${today.length}`} on={show === 'today'} onPress={() => setShow('today')} />
      </Chips>
      <Grid cols={1} wide={2}>
        {more.shown.map(({s, r}) => {
          const st = V.stateOf(s, r);
          return <Item key={r.id} icon="Syringe" tone={st.tone} title={V.vaxName(r)} sub={`${s.kyc.farm} · ${s.flock.shed} · ${V.ageText(r.age)} · ${short(V.dateOf(s, r.age))}`} right={<Pill t={st.t} tone={st.tone} />} onPress={() => onOpen(s.id)} />;
        })}
      </Grid>
      {more.more ? <Btn t={more.all ? 'Show less' : `Show all ${rows.length}`} sm onPress={more.toggle} /> : null}
      {rows.length ? null : <Hint t="Nothing due here." />}
      <LinkSheet open={link} onClose={() => setLink(false)} onOpen={onOpen} />
    </Col>
  );
};
export const Gallery: React.FC<{onOpen: (id: string) => void}> = ({onOpen}) => {
  const {list} = V.vaxStore.use();
  const [q, setQ] = useState('');
  const [gone, setGone] = useState<Schedule | null>(null);
  const shown = list.filter(s => `${s.kyc.farm} ${s.flock.shed} ${s.flock.breed} ${s.link?.id ?? ''}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Col gap={12}>
      <SearchIn v={q} onChange={setQ} ph="Search farm, shed, breed or ID" />
      <Grid cols={1} wide={3} gap={12}>
        {shown.map(s => {
          const n = V.counts(s);
          return (
            <Card key={s.id}>
              <Row wrap gap={6}>
                <Pill t={s.flock.kind} tone="blu" />
                {s.kyc.verified ? <Pill t="KYC" tone="ok" icon="ShieldCheck" /> : <Pill t="No KYC" tone="amb" />}
                <Pill t={s.approval ? `Approved · ${s.approval.method}` : 'Draft'} tone={s.approval ? 'ok' : 'gry'} />
              </Row>
              <T k="b">{`${s.kyc.farm} · ${s.flock.shed}`}</T>
              <T k="s">{`${s.flock.breed} · ${s.rows.length} vaccines · ${n.Given} done`}</T>
              <T k="xs">{s.link?.id ?? `Saved ${s.saved}`}</T>
              <Chips>
                <Btn t="Open" sm kind="dk" onPress={() => onOpen(s.id)} />
                <Btn
                  t="New flock"
                  sm
                  icon="Copy"
                  onPress={() => {
                    onOpen(V.copyFor(s.id));
                    say('Copied for a new flock. Set the placement date.');
                  }}
                />
                <Btn t="Delete" sm onPress={() => setGone(s)} />
              </Chips>
            </Card>
          );
        })}
      </Grid>
      {shown.length ? null : <Empty icon="FolderOpen" title="No schedule found" t="Saved schedules appear here." />}
      <Sheet
        open={!!gone}
        title="Delete this schedule?"
        onClose={() => setGone(null)}
        footer={
          <Row>
            <Btn t="Keep" full onPress={() => setGone(null)} />
            <Btn
              t="Delete"
              kind="red"
              full
              onPress={() => {
                if (gone) {
                  V.remove(gone.id);
                }
                setGone(null);
              }}
            />
          </Row>
        }>
        <T k="s">{gone ? `${gone.kyc.farm} · ${gone.flock.shed} · ${gone.flock.breed}. This can’t be undone.` : ''}</T>
      </Sheet>
    </Col>
  );
};

const Fact: React.FC<{k: string; v: string}> = ({k, v}) => (
  <Col gap={1}>
    <T k="xs">{k}</T>
    <T k="b">{v}</T>
  </Col>
);

/* ── Flock tab ── */
export const KycCard: React.FC<S> = ({s}) => {
  const k = s.kyc;
  const req = V.REQUESTS.find(r => r.id === s.link?.id);
  return (
    <Card L="A" title={s.link ? 'Linked request and farm KYC' : 'Farm KYC'} sub={refText(s)} right={<Pill t={k.verified ? 'KYC verified' : 'No KYC'} tone={k.verified ? 'ok' : 'amb'} />}>
      <Item flat av={k.farm} title={k.farm} sub={[k.owner, k.place].filter(Boolean).join(' · ')} />
      {k.verified ? (
        <Grid cols={1} wide={2} gap={12}>
          {(
            [
              ['Owner mobile', k.mobile],
              ['Farm reg. no.', k.reg],
              ['GPS', k.gps],
              ['Capacity', k.capacity],
              ['KYC verified', k.verified],
              ['Attached', s.attached],
            ] as const
          ).map(([a, b]) => (
            <KV key={a} k={a} v={b} />
          ))}
        </Grid>
      ) : (
        <Note t="New farm: no KYC on file. The farmer completes KYC in the FarmX app." />
      )}
      {req ? (
        <Chips>
          <Btn
            t="Refresh KYC"
            sm
            icon="RefreshCw"
            onPress={() => {
              V.edit(s.id, x => (x.kyc = {...req.kyc}));
              say('KYC is up to date (sample)');
            }}
          />
          <Btn t="Unlink" sm onPress={() => V.edit(s.id, x => (x.link = null))} />
        </Chips>
      ) : null}
    </Card>
  );
};
export const FlockCard: React.FC<S> = ({s}) => {
  const f = s.flock;
  const set = (p: Partial<Schedule['flock']>) => V.edit(s.id, x => Object.assign(x.flock, p));
  return (
    <Card L="B" title="Flock" sub={s.link ? 'Autofilled from the request, editable' : 'Fill in the flock'}>
      <Grid cols={1} wide={2}>
        <Sel label="Type" v={f.kind} opts={KINDS.map(k => [k, k] as [string, string])} onChange={v => set({kind: v as typeof f.kind, breed: BREEDS[v as typeof f.kind][0]})} />
        <Sel label="Breed" v={f.breed} opts={[...new Set([...BREEDS[f.kind], f.breed])].map(b => [b, b] as [string, string])} onChange={breed => set({breed})} />
      </Grid>
      <Grid cols={2} wide={4}>
        <In label="Shed" v={f.shed} onChange={shed => set({shed})} />
        <In label="Batch" v={f.batch} onChange={batch => set({batch})} />
        <Num label="Flock size" v={f.birds} onChange={v => set({birds: Math.max(0, Math.round(v ?? 0))})} />
        <In label="Hatchery" v={f.hatchery} onChange={hatchery => set({hatchery})} />
      </Grid>
    </Card>
  );
};
export const PlaceCard: React.FC<S> = ({s}) => {
  const f = s.flock;
  const age = V.ageToday(s);
  const set = (p: Partial<Schedule['flock']>) => V.edit(s.id, x => Object.assign(x.flock, p));
  return (
    <Card L="D" title="Placement" sub="Every date is worked out from these two">
      <Grid cols={2}>
        <Dt label="Placement date" v={f.placed} onChange={placed => set({placed})} />
        <Num label="Chick age (days)" v={f.chickAge} onChange={v => set({chickAge: Math.max(0, Math.min(140, Math.round(v ?? 1)))})} />
      </Grid>
      <Grid cols={3}>
        <Fact k="Age today" v={`${age} d`} />
        <Fact k="Weeks" v={(age / 7).toFixed(1)} />
        <Fact k="Placed" v={short(f.placed)} />
      </Grid>
    </Card>
  );
};
export const VetCard: React.FC = () => (
  <Card L="E" title="Veterinarian" sub="Pre-fills the e-approval">
    <Item flat av="P Rama" title={VET.name} sub={`${VET.degree} · ${VET.reg}`} right={<Pill t="Verified" tone="ok" icon="ShieldCheck" />} />
  </Card>
);
export const SummaryCard: React.FC<S> = ({s}) => {
  const n = V.counts(s);
  const next = V.nextRow(s);
  return (
    <Card>
      <Item flat av={s.kyc.farm} title={s.kyc.farm} sub={`${s.flock.shed} · ${s.flock.batch || 'no batch'} · ${s.flock.breed}`} right={<Pill t={s.kyc.verified ? 'KYC verified' : 'No KYC'} tone={s.kyc.verified ? 'ok' : 'amb'} />} />
      <Grid cols={4}>
        {(
          [
            ['Age', `${V.ageToday(s)} d`],
            ['Type', s.flock.kind.split(' ').pop() as string],
            ['Birds', s.flock.birds.toLocaleString('en-IN')],
            ['Done', `${n.Given}/${s.rows.length}`],
          ] as const
        ).map(([a, b]) => (
          <Fact key={a} k={a} v={b} />
        ))}
      </Grid>
      {s.approval ? (
        <Note tone="ok" t={`Approved (demo): ${VET.name} · ${s.approval.method} · ${s.approval.at}`}>
          <T k="xs">{`Schedule ID ${s.approval.sid}`}</T>
        </Note>
      ) : null}
      {next ? (
        <Panel>
          <T k="xs">Next vaccine</T>
          <T k="b">{V.vaxName(next)}</T>
          <T k="s">{`${V.stateOf(s, next).t} · ${long(V.dateOf(s, next.age))} · ${next.route} · ${V.vials(s.flock.birds)} vials`}</T>
        </Panel>
      ) : null}
    </Card>
  );
};
