import React, {useMemo, useState} from 'react';
import * as E from '../../vetcore/engine/feed';
import type {Formula, Sp} from '../../vetcore/engine/feed';
import {inFolder, sameName} from '../../vetcore/feed/folders';
import * as F from '../../vetcore/feed/store';
import {feed, type ManRow, type Saved} from '../../vetcore/feed/store';
import {Btn, Card, Chip, Chips, Col, Empty, Grid, Grow, Hint, Icon, In, Item, Pill, Row, SearchIn, Sheet, T} from '../../vetkit';

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const SPECIES: [Sp, string][] = [
  ['broiler', 'Broiler'],
  ['layer', 'Layer'],
  ['breeder', 'Breeder'],
];

const Diet: React.FC<{f: Formula; man?: ManRow[]; name: string; sub: string; onUse: () => void; children?: React.ReactNode}> = ({f, man, name, sub, onUse, children}) => {
  const {lib} = feed.use();
  const prices = lib.map(g => g.price).join();
  // Solving a diet takes a moment, so it runs again only when a price changes.
  const r = useMemo(() => (man ? E.manualResult(f, F.feed.s.lib, man) : E.solveFormula(f, F.feed.s.lib, {noElastic: true})), [f, man, prices]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Card>
      <T k="b">{name}</T>
      <T k="s">{sub}</T>
      {man || r.status === 'optimal' ? (
        <Row wrap gap={6}>
          <Pill t={`CP ${E.fx(r.nut.cp, 1)}%`} />
          <Pill t={`ME ${E.fx(r.nut.me, 0)}`} />
          <Pill t={`${E.inr(r.cost / 1000)}/kg today`} tone="ok" />
        </Row>
      ) : (
        <Pill t="Not feasible at today’s prices" tone="amb" />
      )}
      <Chips>
        <Btn t="Use formula" kind="dk" sm onPress={onUse} />
        {children}
      </Chips>
    </Card>
  );
};
const SavedDiets: React.FC<{list: Saved[]; path?: boolean}> = ({list, path}) => (
  <Grid cols={1} wide={3}>
    {list.map(m => (
      <Diet key={m.id} f={m.f} man={m.man} name={m.name} sub={[path && [m.farm, m.sub].filter(Boolean).join(' › '), `Saved ${m.date}${m.cost === null ? '' : ` at ${E.inr(m.cost)}/kg`}`, m.man && 'hand formula'].filter(Boolean).join(' · ')} onUse={() => F.openSaved(m)}>
        <Btn t="Rename or move" sm onPress={() => F.openMove(m)} />
        <Btn t="Delete" sm onPress={() => F.change(s => (s.my = s.my.filter(x => x.id !== m.id)))} />
      </Diet>
    ))}
  </Grid>
);
const Dir: React.FC<{t: string; sub: string; onPress: () => void}> = ({t, sub, onPress}) => <Item icon="Folder" tone="amb" title={t} sub={sub} right={<Icon n="ChevronRight" size={18} c="mut" />} onPress={onPress} />;
const NewFolder: React.FC<{t: string; ph: string; onAdd: (name: string) => void}> = ({t, ph, onAdd}) => {
  const [name, setName] = useState('');
  return (
    <Row>
      <Grow>
        <In v={name} onChange={setName} ph={ph} max={60} />
      </Grow>
      <Btn
        t={t}
        sm
        icon="Plus"
        disabled={!name.trim()}
        onPress={() => {
          onAdd(name);
          setName('');
        }}
      />
    </Row>
  );
};
/** Where the vet is, each step a way back. */
const Crumbs: React.FC<{path: [string, (() => void)?][]}> = ({path}) => (
  <Row wrap gap={4}>
    {path.map(([t, go], i) => (
      <Row key={t + i} gap={4}>
        {i ? <Icon n="ChevronRight" size={15} c="mut" /> : null}
        {go ? <Btn t={t} sm kind="gh" onPress={go} /> : <T k="b">{t}</T>}
      </Row>
    ))}
  </Row>
);

const Ready: React.FC<{sp: string}> = ({sp}) => {
  const list = useMemo(() => E.GALLERY.map((g, i) => ({g, i, f: F.fromGallery(i)})).filter(x => x.g.sp === sp), [sp]);
  return (
    <>
      <Hint t="Costs re-run at your current ingredient prices and nutrient values." />
      <Grid cols={1} wide={3}>
        {list.map(({g, i, f}) => (
          <Diet key={i} f={f} name={g.name} sub={`${E.findBreed(f.breed)?.n}, ${E.PHASES[f.phase].label}. ${g.tag}`} onUse={() => F.takeFormula(F.fromGallery(i))} />
        ))}
      </Grid>
    </>
  );
};
const Root: React.FC = () => {
  const {my, dirs} = feed.use();
  const [q, setQ] = useState('');
  const has = (...t: string[]) => t.join(' ').toLowerCase().includes(q.trim().toLowerCase());
  const farms = q.trim() ? dirs.filter(d => has(d.farm)) : dirs;
  const hits = q.trim() ? my.filter(m => has(m.name, m.farm, m.sub)) : [];
  return (
    <>
      <Row between>
        <T k="h2">Farm folders</T>
        <Pill t={`${count(dirs.length, 'farm', 'farms')} · ${count(my.length, 'formula', 'formulas')}`} />
      </Row>
      <SearchIn v={q} onChange={setQ} ph="Search farm or formula" />
      <Hint t="A new farm name on Setup makes its folder here. Its formulas are saved in it by name." />
      <Grid cols={1} wide={3}>
        {farms.map(d => (
          <Dir key={d.farm} t={d.farm} sub={[count(inFolder(my, d.farm).length, 'formula', 'formulas'), d.subs.length ? count(d.subs.length, 'subfolder', 'subfolders') : ''].filter(Boolean).join(' · ')} onPress={() => F.openFolder({farm: d.farm, sub: ''})} />
        ))}
        {q.trim() ? null : <Dir t="Ready-made formulas" sub={`${E.GALLERY.length} formulas · ${SPECIES.length} subfolders`} onPress={() => F.openFolder({farm: '', sub: '', ready: true})} />}
      </Grid>
      {hits.length ? <SavedDiets list={hits} path /> : null}
      {q.trim() && !farms.length && !hits.length ? <Empty icon="FolderOpen" title="Nothing found" t="Try another farm or formula name." /> : null}
      {q.trim() ? null : <NewFolder t="New farm" ph="Farm name" onAdd={name => F.addFolder(name)} />}
    </>
  );
};

export const Library: React.FC = () => {
  const {my, dirs, at} = feed.use();
  const root = () => F.openFolder(null);
  const home: [string, () => void] = ['Diet library', root];
  if (at?.ready) {
    const up = () => F.openFolder({farm: '', sub: '', ready: true});
    const sp = SPECIES.find(([k]) => k === at.sub);
    return (
      <Col gap={12}>
        <Crumbs path={sp ? [home, ['Ready-made formulas', up], [sp[1]]] : [home, ['Ready-made formulas']]} />
        {sp ? (
          <Ready sp={sp[0]} />
        ) : (
          <Grid cols={1} wide={3}>
            {SPECIES.map(([k, t]) => (
              <Dir key={k} t={t} sub={count(E.GALLERY.filter(g => g.sp === k).length, 'formula', 'formulas')} onPress={() => F.openFolder({farm: '', sub: k, ready: true})} />
            ))}
          </Grid>
        )}
      </Col>
    );
  }
  const dir = at && dirs.find(d => d.farm === at.farm);
  if (!at || !dir) {
    return (
      <Col gap={12}>
        <Root />
      </Col>
    );
  }
  const list = inFolder(my, at.farm, at.sub);
  const empty = !inFolder(my, at.farm, at.sub || undefined).length;
  return (
    <Col gap={12}>
      <Crumbs path={at.sub ? [home, [at.farm, () => F.openFolder({farm: at.farm, sub: ''})], [at.sub]] : [home, [at.farm]]} />
      {at.sub || !dir.subs.length ? null : (
        <Grid cols={1} wide={3}>
          {dir.subs.map(x => (
            <Dir key={x} t={x} sub={count(inFolder(my, at.farm, x).length, 'formula', 'formulas')} onPress={() => F.openFolder({farm: at.farm, sub: x})} />
          ))}
        </Grid>
      )}
      {list.length ? <SavedDiets list={list} /> : at.sub || !dir.subs.length ? <Empty icon="FolderOpen" title="No formulas here yet" t="Make one for this farm, then Save to diet library." /> : null}
      {at.sub ? null : <NewFolder key={at.farm} t="New subfolder" ph="Shed, flock or age" onAdd={sub => F.addFolder(at.farm, sub)} />}
      <Chips>
        <Btn t="New formula for this farm" kind="pri" sm icon="Plus" onPress={() => F.startFor(at)} />
        {empty ? <Btn t="Delete folder" sm icon="Trash2" onPress={() => F.removeFolder(at)} /> : null}
      </Chips>
    </Col>
  );
};

/** Asks for the name and the folder, for a new formula and for one that is moved. */
export const SaveSheet: React.FC = () => {
  const {save: c, dirs} = feed.use();
  if (!c) {
    return null;
  }
  const set = (p: Partial<F.SaveCard>) => F.change(s => s.save && Object.assign(s.save, p));
  const close = () => F.change(s => (s.save = null));
  const subs = dirs.find(d => sameName(d.farm, c.farm))?.subs ?? [];
  return (
    <Sheet
      open
      title={c.id ? 'Rename or move' : 'Save to diet library'}
      onClose={close}
      footer={
        <Row>
          <Btn t="Cancel" full onPress={close} />
          <Btn t={c.id ? 'Save changes' : 'Save'} kind="pri" full onPress={F.applySave} />
        </Row>
      }>
      <In label="Formula name" v={c.name} onChange={name => set({name})} max={80} />
      <In label="Farm folder" v={c.farm} onChange={farm => set({farm})} max={60} />
      {dirs.length ? (
        <Chips>
          {dirs.map(d => (
            <Chip key={d.farm} t={d.farm} on={sameName(d.farm, c.farm)} onPress={() => set({farm: d.farm, sub: ''})} />
          ))}
        </Chips>
      ) : null}
      <In label="Subfolder (optional)" v={c.sub} onChange={sub => set({sub})} ph="Shed, flock or age" max={60} />
      {subs.length ? (
        <Chips>
          {subs.map(x => (
            <Chip key={x} t={x} on={sameName(x, c.sub)} onPress={() => set({sub: sameName(x, c.sub) ? '' : x})} />
          ))}
        </Chips>
      ) : null}
      <Hint t={`Goes into: ${F.willSaveIn(c)}. A new name makes a new folder.`} />
    </Sheet>
  );
};
