import { useStore } from '../state/store';

/** Use the active tree's existing atlas and the same bright frame as an allocated travel node. */
export default function AttributeIcon({ icon }: Readonly<{ icon: string }>) {
  const atlas = useStore(s => s.status.kind === 'ready' ? s.status.atlases.atlases.get('skills') : undefined);
  const texture = atlas?.textures.get('normalActive:' + icon);
  if (!atlas || !texture) return <span className="attribute-icon-placeholder" aria-hidden="true" />;

  const { frame, source } = texture;
  // CSS positions percentages within the space left after subtracting the background size.
  const x = frame.x / (source.width - frame.width) * 100;
  const y = frame.y / (source.height - frame.height) * 100;
  return <span className="attribute-icon" aria-hidden="true" style={{
    backgroundImage: `url("${atlas.imageUrl}")`,
    backgroundSize: `${source.width / frame.width * 100}% ${source.height / frame.height * 100}%`,
    backgroundPosition: `${x}% ${y}%`,
  }} />;
}
