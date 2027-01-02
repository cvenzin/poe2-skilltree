// Common/Icon*Four portraits in sheet order. IDs stay stable when builds
// switch versions or when an ascendancy uses a different display name.
const portraits = [
  'Witch', 'Witch1', 'Witch2', 'Witch3', 'Ranger', 'Ranger1',
  'Ranger3', 'Duelist', 'Duelist1', 'Duelist2', 'Shadow', 'Shadow1',
  'Shadow2', 'Warrior', 'Warrior1', 'Warrior2', 'Warrior3', 'Sorceress',
  'Sorceress1', 'Sorceress2', 'Sorceress3', 'Huntress', 'Huntress1', 'Huntress2',
  'Huntress3', 'Mercenary', 'Mercenary1', 'Mercenary2', 'Mercenary3', 'Monk',
  'Monk1', 'Monk2', 'Monk3', 'Druid', 'Druid1', 'Druid2',
];

export default function BuildPortrait({ character, size }: Readonly<{ character: string | null; size: number }>) {
  const index = portraits.indexOf(character ?? '');
  if (index < 0) return <img src={import.meta.env.BASE_URL + 'favicon.svg'} width={size} height={size} alt="" />;
  return <span aria-hidden="true" className="build-portrait" style={{
    width: size, height: size,
    backgroundImage: `url(${import.meta.env.BASE_URL}portraits-1.0.webp)`,
    backgroundPosition: `${index % 6 * 20}% ${Math.floor(index / 6) * 20}%`,
  }} />;
}
