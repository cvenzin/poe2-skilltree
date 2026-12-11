import { hasThirdSet, isWeaponMastery } from '../state/weaponMasteries';
import { useStore } from '../state/store';
import { bucketOf, type AllocationMode } from '../state/allocation';
import { tokenizeStatLine } from '../interaction/statsMarkup';
import { useMemo } from 'react';
import KeyboardNodeInspector from './KeyboardNodeInspector';
import { modeName, pathCost, proposeNodeEdit } from '../interaction/nodeActions';
import { palette, fontDisplay } from './theme';
import type { TreeNode } from '../data/types';
import { classOverrides, selectedVariant } from '../data/passiveDisplay';
import { attributeNode } from '../state/attributes';
import { passiveTooltipNode } from '../interaction/passiveEffects';
import NodeTooltipFrame from './NodeTooltipFrame';
import InstillingInfo from './InstillingInfo';

/**
 * DOM-overlay tooltip anchored near the cursor at the hovered node's client
 * coordinates, clamped on desktop and anchored opposite the touch on mobile.
 * Renders the name, tokenized stats, and weapon-set allocation state when enabled.
 */
export default function NodeTooltip() {
  const hovered = useStore((s) => s.hovered);
  const pending = useStore((s) => s.pendingRemoval);
  const allocation = useStore((s) => s.allocation);
  const choices = useStore((s) => s.attributeChoices);
  const ascendancyId = useStore((s) => s.ascendancyId);
  const className = useStore((s) => s.className);
  const allocationMode = useStore((s) => s.allocationMode);
  const previewPath = useStore((s) => s.previewPath);
  // When the sets UI is off, suppress all weapon-set vocabulary in the tooltip.
  const showSets = useStore((s) => s.weaponSetsEnabled);
  const data = useStore((s) =>
    s.status.kind === 'ready' ? s.status.data : null
  );
  const isMobile = hovered?.inputType === 'touch';
  const nodeKey = hovered?.nodeKey;
  const pointerRemoval = hovered?.inputType === 'mouse' || hovered?.inputType === 'pen';
  const proposal = useMemo(() => nodeKey && data && !data.nodes[nodeKey]?.isBlighted && (bucketOf(allocation, nodeKey) === null || (pointerRemoval && !data.nodes[nodeKey]?.isGenericAttribute))
    ? proposeNodeEdit(nodeKey, data, { allocation, ascendancyId, className, allocationMode }) : null,
    [nodeKey, data, allocation, ascendancyId, className, allocationMode, pointerRemoval]);
  if (!hovered || !data || pending) return null;
  const original = classOverrides(data, className)[hovered.nodeKey] ?? data.nodes[hovered.nodeKey];
  if (!original?.name) return null;
  const node = passiveTooltipNode(attributeNode(original, choices[hovered.nodeKey], data), data, allocation, ascendancyId);
  const variant = selectedVariant(node, allocation.shared, data);
  const masterySlot = Object.entries(allocation.masteries ?? {}).find(([, key]) => key === hovered.nodeKey)?.[0];
  // Ascendancy nodes aren't weapon-set-split — suppress the allocation-state
  // block for them (always shared). Also suppress entirely when the sets UI is
  // off, so new users never see weapon-set wording.
  const bucket = (!showSets || node.ascendancyId || node.isBlighted) ? null : bucketOf(allocation, hovered.nodeKey);
  const refund = proposal && typeof proposal !== 'string' && !proposal.error && proposal.path.length === 0 && proposal.removed.length > 0
    ? pathCost(proposal.next, allocation, data, ascendancyId) : null;

  const error = typeof proposal === 'string' ? proposal : proposal?.error;
  const contents = <>
    <NodeTooltipContents node={node} bucket={bucket} dismissible={isMobile} third={hasThirdSet(data, allocation.shared)} />
    {node.variantEffects && hovered.inputType !== 'keyboard' && <>
      {variant && <NodeTooltipContents node={variant} bucket={null} />}
      <div className="node-tooltip-note">{variant ? 'Change choice or refund' : 'Choose an option'}</div>
    </>}
    {node.id === 'AscendancyDuelist1ThreeWeaponSetsNode_' &&
      <div className="node-tooltip-note">Unlocks Set 3 and the Weapon Masteries controls.</div>}
    {isWeaponMastery(node) && <div className="node-tooltip-note">
      {masterySlot ? `Assigned to Set ${masterySlot.slice(-1)}. ` : 'Fills the first empty set. '}
      Choose a specific set under Weapon Masteries.
    </div>}
    {proposal && typeof proposal !== 'string' && proposal.path.length > 0 &&
      <div className="node-tooltip-note">{pathCost(allocation, proposal.next, data, ascendancyId)}</div>}
    {error && hovered.inputType !== 'keyboard' && <div className="node-tooltip-note">{error}</div>}
    {refund && <div className="node-tooltip-note">{refund === 'Free' ? 'No points refunded' : `${refund} refunded`}</div>}
    {isMobile && !node.variantEffects && previewPath?.length && proposal && typeof proposal !== 'string' && !proposal.error
      ? <div className="node-tooltip-note">Tap again to allocate</div> : null}
  </>;
  if (hovered.inputType === 'keyboard') return <KeyboardNodeInspector nodeKey={hovered.nodeKey} data={data}>{contents}</KeyboardNodeInspector>;
  return (
    <NodeTooltipFrame key={`${isMobile}:${hovered.nodeKey}`} hovered={hovered} isMobile={isMobile}>
      {contents}
    </NodeTooltipFrame>
  );
}

function NodeTooltipContents({ node, bucket, dismissible, third }: Readonly<{ node: TreeNode; bucket: AllocationMode | null; dismissible?: boolean; third?: boolean }>) {
  const stats = node.stats ?? [];
  return (
    <>
      <div style={dismissible ? { ...headerStyle, position: 'sticky', top: 0, zIndex: 1, padding: '8px 40px', background: palette.panelBgSolid } : headerStyle}>
        {node.name}
        {dismissible && <button className="node-tooltip-close" type="button" aria-label="Dismiss node inspection"
          onClick={() => useStore.getState().dismissInspection()}>×</button>}
      </div>
      {stats.length > 0 && (
        <ul style={statsListStyle}>
          {stats.map((s) => (
            <li key={s} style={statLineStyle}>
              <StatBody text={s} />
            </li>
          ))}
        </ul>
      )}
      {bucket && <AllocationState bucket={bucket} third={third} />}
      {node.isBlighted && <InstillingInfo node={node} />}
    </>
  );
}

/** Footer block showing the weapon-set allocation state of an allocated node:
 *  which bucket it's in and which weapon sets it's active / inactive in. */
function AllocationState({ bucket, third }: Readonly<{ bucket: AllocationMode; third?: boolean }>) {
  const sets = third ? ['set1', 'set2', 'set3'] as const : ['set1', 'set2'] as const;
  const lines = bucket === 'shared' ? [
    { label: 'Allocated', value: 'Shared' },
    { label: 'Active in', value: third ? 'All three weapon sets' : 'Weapon Set 1 and Weapon Set 2' },
  ] : [
    { label: 'Allocated', value: `Weapon ${modeName[bucket]} only` },
    { label: 'Active in', value: `Weapon ${modeName[bucket]}` },
    { label: 'Inactive in', value: sets.filter((key) => key !== bucket).map((key) => `Weapon ${modeName[key]}`).join(' and ') },
  ];
  return (
    <div style={allocStateStyle}>
      {lines.map((line) => (
        <div key={line.label} style={allocLineStyle}>
          <span style={allocLabelStyle}>{line.label}</span>
          <span>{line.value}</span>
        </div>
      ))}
    </div>
  );
}

// A single stat string may itself contain `\n`-separated lines and embedded
// `• ` sub-bullets (see Hollow Palm Technique, Runic Meridians, etc.).
// Render plain lines as paragraphs and bullet-prefixed lines as a nested
// list with hanging indent so wrapped text aligns under the text, not the
// bullet character. Each line is tokenized for `<underline>{...}` markup
// (e.g. "Grants Skill: <underline>{Fire Spell on Hit}").
function StatBody({ text }: Readonly<{ text: string }>) {
  const lines = text.split('\n').map((line) => {
    const m = /^•\s*(.*)$/.exec(line);
    // `noUncheckedIndexedAccess` widens m[1] to `string | undefined` even
    // though group 1 (`(.*)`) always captures. Default to the raw line so
    // TS doesn't have to be convinced.
    return m
      ? ({ kind: 'bullet', text: m[1] ?? line } as const)
      : ({ kind: 'text', text: line } as const);
  });
  return (
    <div style={statBodyStyle}>
      {lines.map((line, i) => {
        const key = `${i}:${line.kind}:${line.text}`;
        return line.kind === 'bullet' ? (
          <div key={key} style={subBulletStyle}>
            <span style={subBulletMarkStyle} aria-hidden>•</span>
            <span><StatTokens text={line.text} /></span>
          </div>
        ) : (
          <div key={key}><StatTokens text={line.text} /></div>
        );
      })}
    </div>
  );
}

/** Render a single stat line, wrapping `<underline>{...}` segments in an
 *  underlined span. The tokenizer also strips `[Tag|Display]` markup to
 *  display text, so the consumer doesn't have to pre-strip. */
function StatTokens({ text }: Readonly<{ text: string }>) {
  const tokens = tokenizeStatLine(text);
  return (
    <>
      {tokens.map((tok, i) => {
        const key = `${i}:${tok.kind}`;
        return tok.kind === 'underline'
          ? <span key={key} style={underlineStyle}>{tok.text}</span>
          : <span key={key}>{tok.text}</span>;
      })}
    </>
  );
}

const underlineStyle: React.CSSProperties = {
  textDecoration: 'underline',
  textDecorationColor: palette.textMetal,
};

// Allocation-state footer: a separated block under the stats listing the
// node's weapon-set bucket and active/inactive sets.
const allocStateStyle: React.CSSProperties = {
  padding: '8px 14px',
  borderTop: `1px solid ${palette.border}`,
  background: palette.headerBg,
  display: 'flex',
  flexDirection: 'column',
  gap: 3,
  fontSize: 'var(--font-hint)',
};

const allocLineStyle: React.CSSProperties = {
  display: 'flex',
  gap: 6,
  color: palette.textMetal,
};

const allocLabelStyle: React.CSSProperties = {
  color: palette.textMuted,
  textTransform: 'uppercase',
  letterSpacing: 0.6,
  fontSize: 'var(--font-meta)',
  minWidth: '5.5em',
  flexShrink: 0,
};

const headerStyle: React.CSSProperties = {
  textAlign: 'center',
  fontSize: 'var(--font-node-title)',
  fontWeight: 700,
  fontFamily: fontDisplay,
  color: palette.textTitle,
  background: palette.headerBg,
  padding: '8px 14px',
  borderBottom: `1px solid ${palette.border}`,
  letterSpacing: 0.6,
  textShadow: `0 0 8px ${palette.runeGlow}, 0 1px 2px rgba(0, 0, 0, 0.8)`,
};

const statsListStyle: React.CSSProperties = {
  margin: 0,
  padding: '10px 14px',
  listStyle: 'none',
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
};

// Each top-level entry gets a left-border accent stripe so adjacent entries
// stay visually distinct even when one entry wraps to multiple lines or
// contains an embedded sub-bullet list. The stripe is the entry boundary.
const statLineStyle: React.CSSProperties = {
  color: palette.textMetal,
  borderLeft: `2px solid ${palette.runeDark}`,
  paddingLeft: 8,
};

const statBodyStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 2,
};

// Hanging-indent for sub-bullets: the • lives in a fixed-width gutter while
// the text column wraps. This keeps a wrapped sub-bullet line aligned under
// the text, not under the bullet glyph.
const subBulletStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1em 1fr',
  columnGap: 4,
};

const subBulletMarkStyle: React.CSSProperties = {
  color: palette.textMetal,
  textAlign: 'center',
};
