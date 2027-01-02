import ControlIcon from './ControlIcon';
import DialogHeader from './DialogHeader';
import { useEffect, useId, useRef, useState } from 'react';
import BuildNameField from './BuildNameField';
import type { TreeData } from '../data/types';
import { GGG_UPLOAD_URL } from '../siteMetadata';
import { useStore } from '../state/store';
import { readSnapshot } from '../state/persistence';
import { currentBuildName } from '../state/buildLibrary';
import { createGggBuild, gggBuildFilename } from '../state/gggBuild';
import { allocationSize } from '../state/allocation';
import { downloadBuildFile } from './buildDownload';
import './ExportBuildDialog.css';

export default function ExportBuildDialog({ data, onClose }: Readonly<{ data: TreeData; onClose: () => void }>) {
  const hasSkills = useStore((s) => Boolean(s.gems));
  const hasCampaign = useStore(s => !!s.campaign);
  const className = useStore((s) => s.className);
  const ascendancyId = useStore((s) => s.ascendancyId);
  const version = useStore((s) => s.activeVersion);
  const allocation = useStore((s) => s.allocation);
  const ascendancy = data.classes.flatMap((cls) => cls.ascendancies).find((asc) => asc.id === ascendancyId);
  const [name, setName] = useState(() => currentBuildName() ?? `${ascendancy?.name ?? className ?? 'My'} passive tree`);
  const [downloadedFile, setDownloadedFile] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const count = allocationSize(allocation);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    // Focus the close action without opening the phone's keyboard on entry.
    return () => dialog?.close();
  }, []);

  const dismiss = () => {
    // Close before unmounting so the toolbar is no longer inert when focus returns.
    dialogRef.current?.close();
    onClose();
  };

  const onDownload = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setDownloadedFile(null);
    try {
      const snapshot = version ? readSnapshot(version) : null;
      if (!snapshot) throw new Error('Your tree is still loading. Try again in a moment.');
      const build = createGggBuild(snapshot, data, name, new URL(import.meta.env.BASE_URL, location.origin).href);
      const filename = gggBuildFilename(build.name, snapshot.version);
      downloadBuildFile(build, filename);
      setDownloadedFile(filename);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The download could not start. Please try again.');
    }
  };

  return (
    <dialog ref={dialogRef} className="ui-dialog build-export" aria-labelledby={titleId}
      aria-describedby={descriptionId} onCancel={(event) => { event.preventDefault(); dismiss(); }}
      onKeyDown={(event) => event.stopPropagation()}>
      <DialogHeader titleId={titleId} title="Export to PoE 2" closeLabel="Close export" onClose={dismiss} />
      <div className="ui-dialog-body">
        <div>
          <p id={descriptionId} className="build-export__summary">
            <strong>{className}{ascendancy?.name ? ` · ${ascendancy.name}` : ''}</strong>
            <span>Game patch {version}</span>
          </p>
          <a className="ui-link" href={`${import.meta.env.BASE_URL}guides/export-to-poe2/`}
            target="_blank" rel="noopener noreferrer">Import help for PC, Xbox &amp; PS5 <ControlIcon name="external" size={16} /></a>
        </div>
        <form onSubmit={onDownload}>
          <section aria-label="Download your build">
            <h3><span>1</span> Download build file</h3>
            <BuildNameField value={name} onChange={value => { setName(value); setDownloadedFile(null); }} />
            <p>The .build file includes shared passives and Sets 1 and 2. It recommends attribute bonuses, ascendancy variants and mastery assignments.</p>
            {hasSkills && <p role="note">Your skills and supports are available through the planner link inside the file.</p>}
            {hasCampaign && <p role="note">Campaign rewards are saved only in the planner link inside the file.</p>}
            {allocation.set3.size > 0 && <p role="note"><strong>Set 3 is only in the planner link.</strong> GGG’s file format covers two sets. The link inside the file keeps all three.</p>}
            {count === 0 && <p className="ui-warning">Allocate at least one passive to download a build.</p>}
            <button className="ui-button ui-primary build-export__action" type="submit" disabled={!name.trim() || count === 0}>
              Download build
            </button>
          </section>
          {error && <p role="alert" className="ui-warning">{error}</p>}
        </form>
        <section aria-label="Upload to your account">
          <h3><span>2</span> Upload to your account</h3>
          <p role="status">
            {downloadedFile && <span className="build-export__status">Download started for <strong>{downloadedFile}</strong> </span>}
            Sign in to GGG with your game account and upload {downloadedFile ? 'this file from your downloads' : 'the downloaded .build file'}.
          </p>
          <a className="ui-button build-export__action" href={GGG_UPLOAD_URL} target="_blank" rel="noopener noreferrer">
            Open GGG upload page <ControlIcon name="external" size={16} />
          </a>
        </section>
        <p className="build-export__hint">In-game, open Passive Skills and select your guide in the Build Planner. You spend the points yourself.</p>
      </div>
    </dialog>
  );
}
