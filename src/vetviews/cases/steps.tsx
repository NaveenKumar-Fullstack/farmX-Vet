import React from 'react';
import type {CaseDoc, SectionId} from '../../vetcore/cases/store';
import * as C from '../../vetcore/cases/store';
import {docsFor} from '../../vetcore/cases/sample';
import {Col} from '../../vetkit';
import {DxLibrary, DxRank, LabBlock, Opinion, Report, SampleCounts, SamplePick, SendBlock, Sent, Sign, Suggested, TestPick} from './finish';
import {Birds, DocKind, DocPick, DocRead, Findings, HistPerf, HistTreat, HistVax, Indicators, KycBlock, NO_DOC, NoDoc, OtherDocs, type Part, Rate, Readings, Recorded, Scores, sysOn, systems, Systems} from './record';

/** What the vet has chosen on the document screens, before anything is read. */
export interface Draft {
  kind: string;
  file: string;
  how: string;
  busy: boolean;
}
export const firstDraft = (c: CaseDoc): Draft => ({kind: c.source === 'manual' ? NO_DOC : c.kind ?? '', file: c.file, how: '', busy: false});
export interface Step {
  id: string;
  sec: SectionId | 'Document';
  kicker: string;
  title: string;
  next: string;
  /** What is missing before the vet can go on. */
  stop?: boolean;
  /** Runs when Next is pressed. */
  go?: () => void;
  skip?: boolean;
  El: React.ReactElement;
}
/** The phone design: one thing on each screen. The list follows the choices, so it is made again after every edit. */
export const stepsOf = (c: CaseDoc, d: Draft, set: (p: Partial<Draft>) => void): Step[] => {
  const out: Step[] = [];
  const add = (id: string, sec: Step['sec'], title: string, El: React.ReactElement, more: Partial<Step> = {}) => out.push({id, sec, title, El, kicker: '', next: 'Next', ...more});
  const none = d.kind === NO_DOC;
  add('kind', 'Document', 'Which performance document?', <DocKind c={c} v={d.kind} onPick={kind => set({kind})} />, {stop: !d.kind});
  if (none) {
    add('nodoc', 'Document', 'No performance document', <NoDoc c={c} v={d.how} onPick={how => set({how})} />, {stop: !d.how, go: () => d.how === 'manual' && C.editCase(c.id, x => (x.source = 'manual'))});
    if (d.how === 'other') {
      add('others', 'Document', 'Start from other documents', <OtherDocs c={c} />, {next: 'Read', stop: !c.others.length, go: () => C.readOthers(c.id)});
    }
  } else {
    add('pick', 'Document', 'Pick the document', <DocPick c={c} kind={d.kind} v={d.file} onPick={file => set({file})} />, {
      next: 'Attach and read',
      stop: !d.file,
      go: () => {
        if (d.file !== c.file || !c.source) {
          C.attachDoc(c.id, d.file, docsFor(C.requestOf(c.req)).find(x => x.n === d.file)?.kind ?? 'cumulative');
          set({busy: true});
          setTimeout(() => set({busy: false}), 900);
        }
      },
    });
    add('read', 'Document', 'Document read', <DocRead c={c} busy={d.busy} />, {next: 'Confirm farm KYC', stop: d.busy});
  }
  add('kyc', 'A', 'Farm KYC', <KycBlock key={c.source} c={c} />, {next: 'Confirm KYC', stop: C.kycMissing(c).length > 0, go: () => C.editCase(c.id, x => (x.kycOk = true))});
  if (!none) {
    add('kpi', 'B', 'Flock indicators', <Indicators c={c} />);
    add('hperf', 'C', 'Performance history', <HistPerf c={c} />);
    add('hvax', 'C', 'Vaccine history', <HistVax c={c} />);
    add('htreat', 'C', 'Treatment history', <HistTreat c={c} />);
  }
  const record = (part: Part, sec: 'D' | 'E') => {
    const signs = part === 'signs';
    if (!signs) {
      add('birds', sec, 'Birds opened', <Birds c={c} />);
    }
    add(`${part}-sys`, sec, signs ? 'Which body systems?' : 'Which organ systems?', <Systems c={c} part={part} />);
    systems(part)
      .filter(y => sysOn(c, part).includes(y.id))
      .forEach(y => add(`${part}-${y.id}`, sec, y.n, <Findings key={y.id} c={c} part={part} sys={y.id} />));
    c[part].forEach((f, i) => add(`${part}-rate-${f.n}`, sec, signs ? `How severe? Sign ${i + 1} of ${c[part].length}` : `Rate the lesion ${i + 1} of ${c[part].length}`, <Rate c={c} part={part} f={f} />, {skip: true}));
    if (!signs) {
      add('scores', sec, 'Lesion scoring', <Scores c={c} />, {skip: true});
    }
    add(
      `${part}-sum`,
      sec,
      signs ? 'Clinical signs recorded' : 'Post-mortem recorded',
      <Col gap={12}>
        <Recorded c={c} part={part} />
        {signs ? <Readings c={c} /> : null}
      </Col>,
    );
  };
  record('signs', 'D');
  record('lesions', 'E');
  add(
    'dx',
    'F',
    'Pick diagnoses',
    <Col gap={12}>
      <Suggested c={c} />
      <DxLibrary c={c} />
    </Col>,
  );
  add('rank', 'F', 'Rank your picks', <DxRank c={c} />);
  add('samples', 'G', 'Select samples', <SamplePick c={c} />);
  add('tests', 'G', 'Select tests and panels', <TestPick c={c} />);
  add('counts', 'G', 'Number of samples', <SampleCounts c={c} />);
  add('lab', 'G', 'Lab and pickup', <LabBlock c={c} />);
  add('review', 'H', 'Review report', <Report c={c} />);
  add('opinion', 'H', 'Final opinion', <Opinion c={c} />);
  add('sign', 'H', 'Sign the report', <Sign c={c} />, {stop: !c.signed});
  add('send', 'H', 'Send to farmer', c.sent ? <Sent c={c} /> : <SendBlock c={c} />, {next: 'Done', stop: !c.sent});
  const NAMES = Object.fromEntries(C.SECTIONS);
  out.forEach(s => {
    const mine = out.filter(x => x.sec === s.sec);
    s.kicker = `${s.sec === 'Document' ? 'Document' : `${s.sec} · ${NAMES[s.sec]}`} · ${mine.indexOf(s) + 1} of ${mine.length}`;
  });
  return out;
};
