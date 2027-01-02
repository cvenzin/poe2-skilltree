import 'pixi.js/events';
import { EventBoundary, FederatedPointerEvent, Graphics, Mesh, Sprite, type MeshGeometry } from 'pixi.js';
import { expect, it } from 'vitest';
import type { TreeNode } from '../src/data/types';
import { buildAllocation } from '../src/state/allocation';
import { useStore } from '../src/state/store';
import { closeInspection, commitSearch, inspectLinkedNode } from '../src/ui/searchNavigation';
import { mountScene } from './fixtures/scene';
import { makeTree } from './fixtures/tree';

function tree(extra: Record<string, Partial<TreeNode>> = {}) {
  return makeTree({
    '1': { x: 0, y: -500, icon: 'passive' },
    '2': { x: 0, y: -1000, icon: 'passive', name: 'Travel' },
    '3': { x: 0, y: -1500, icon: 'passive', name: 'Junction' },
    '4': { x: -900, y: -2000, icon: 'notable', name: 'Life West', isNotable: true },
    '5': { x: 900, y: -2000, icon: 'notable', name: 'Life East', isNotable: true },
    '6': { x: 0, y: 1000, isJewelSocket: true },
    '7': { x: -900, y: -1800, isMastery: true, activeEffectImage: 'cluster', in: ['4'] },
    '10': { x: 3000, y: 3000 },
    '11': { x: 3300, y: 3000, icon: 'passive', name: 'Life Bonus', unlockConstraint: { nodes: [2] } },
    ...extra,
  });
}

it('previews and commits the path, then repaints the branch and its cluster on undo and redo', async () => {
  const { node, world } = await mountScene(tree());
  const path = node('3');
  const hitArea = path.hitArea;
  expect(hitArea?.contains(0, 0)).toBe(true);
  const frame = () => (path.children.at(-1) as Sprite).texture.label;
  const cluster = world.children.flatMap(layer => layer.children).find(
    child => child instanceof Sprite && child.texture.label === 'masteryEffectInactive:cluster') as Sprite;
  expect(frame()).toBe('frame:PSSkillFrame');
  const mouse = new FederatedPointerEvent(new EventBoundary());
  mouse.pointerType = 'mouse';
  node('4').emit('pointerover', mouse);
  expect(frame()).toBe('frame:PSSkillFrameHighlighted');
  expect(cluster.texture.label).toBe('masteryEffectInactive:cluster');
  node('4').emit('pointerdown', mouse);
  node('4').emit('pointertap', mouse);
  expect([...useStore.getState().allocation.shared]).toEqual(['2', '3', '4']);
  expect(frame()).toBe('frame:PSSkillFrameActive');
  expect(cluster.texture.label).toBe('masteryEffectActive:cluster');
  useStore.getState().undo();
  expect(frame()).toBe('frame:PSSkillFrame');
  expect(cluster.texture.label).toBe('masteryEffectInactive:cluster');
  useStore.getState().redo();
  expect(frame()).toBe('frame:PSSkillFrameActive');
  expect(path.hitArea).toBe(hitArea);
});

it('previews the default attribute, keeps a chosen bonus on default changes and undoes just the override', async () => {
  const data = tree();
  data.nodes['2']!.isGenericAttribute = true;
  data.skillOverrides = {
    '100': { id: 'generic_attribute_strength', name: 'Strength', icon: 'str', stats: ['+5 Strength'] },
    '101': { id: 'generic_attribute_dexterity', name: 'Dexterity', icon: 'dex', stats: ['+5 Dexterity'] },
  };
  const { node } = await mountScene(data);
  const icon = () => (node('2').children[0] as Sprite).texture.label;
  const s = useStore.getState();
  s.setDefaultAttribute('strength');
  s.setPreviewPath(['2', '3']);
  expect(icon()).toBe('normalActive:str');
  s.dismissInspection();
  expect(icon()).toBe('normalInactive:passive');
  s.requestNodeAllocation('3', data);
  s.setDefaultAttribute('dexterity');
  expect(icon()).toBe('normalActive:str');
  s.setNodeAttribute('2', 'dexterity');
  expect(icon()).toBe('normalActive:dex');
  s.undo();
  expect(icon()).toBe('normalActive:str');
  expect([...useStore.getState().allocation.shared]).toEqual(['2', '3']);
});

it('previews the full shared refund across both sets and restores all branches in one undo', async () => {
  const data = tree();
  const { node, world, viewport, tick } = await mountScene(data);
  const refunds = world.children.find(child => child instanceof Graphics) as Graphics;
  const s = useStore.getState();
  s.setWeaponSetsEnabled(true);
  s.requestNodeAllocation('3', data);
  s.setAllocationMode('set1');
  s.requestNodeAllocation('4', data);
  s.setAllocationMode('set2');
  s.requestNodeAllocation('5', data);
  s.setAllocationMode('shared');
  const before = buildAllocation(['2', '3'], ['4'], ['5']);
  expect(useStore.getState().allocation).toEqual(before);
  s.requestRemoval('3', data);
  expect(refunds.context.instructions).toHaveLength(3);
  viewport.setZoom(1);
  tick();
  expect(refunds.context.instructions).toHaveLength(3);
  s.cancelRemoval();
  expect(refunds.context.instructions).toHaveLength(0);
  expect(useStore.getState().allocation).toEqual(before);
  s.requestRemoval('3', data);
  s.confirmRemoval();
  expect(refunds.context.instructions).toHaveLength(0);
  expect(useStore.getState().allocation).toEqual(buildAllocation(['2'], [], []));
  for (const key of ['4', '5']) expect((node(key).children[0] as Sprite).texture.label).toBe('notableInactive:notable');
  s.undo();
  expect(useStore.getState().allocation).toEqual(before);
  for (const key of ['4', '5']) expect((node(key).children[0] as Sprite).texture.label).toBe('notableActive:notable');
});

it('tracks the allocated filter through edits, including set-only paths, without leaving stale rings', async () => {
  const data = tree();
  const { ctx, node } = await mountScene(data);
  const rings = ctx.searchMatchLayer!.children[0] as Mesh<MeshGeometry>;
  const s = useStore.getState();
  commitSearch('allocated', data);
  expect(rings.visible).toBe(false);
  s.setWeaponSetsEnabled(true);
  s.setAllocationMode('set1');
  s.requestNodeAllocation('2', data);
  expect(rings.visible).toBe(true);
  const single = rings.geometry.indices.length;
  expect(single).toBeGreaterThan(0);
  expect(node('2').alpha).toBe(1);
  expect(node('3').alpha).toBeLessThan(1);
  s.requestNodeAllocation('3', data);
  expect(rings.geometry.indices).toHaveLength(2 * single);
  s.undo();
  expect(rings.geometry.indices).toHaveLength(single);
  s.undo();
  expect(rings.visible).toBe(false);
  expect(node('3').alpha).toBe(1);
  s.redo();
  expect(rings.visible).toBe(true);
  s.clearSearch();
  expect(rings.visible).toBe(false);
  expect(node('3').alpha).toBe(1);
});

it('keeps search focus through zoom, linked inspection and rotation, then restores the fitted overview', async () => {
  const data = tree();
  const { ctx, viewport, node, resize, tick } = await mountScene(data);
  const rings = ctx.searchMatchLayer!.children[0] as Mesh<MeshGeometry>;
  const uniforms = rings.shader!.resources.searchRingUniforms.uniforms;
  const s = useStore.getState();
  commitSearch('life', data);
  const overview = rings.geometry;
  expect(uniforms.uFocusedRing).toBe(-1);
  expect(node('2').alpha).toBeLessThan(1);
  s.stepSearch(-1);
  expect(uniforms.uFocusedRing).toBe(1);
  viewport.setZoom(0.6);
  tick();
  expect(uniforms.uRingZoom).toBeCloseTo(viewport.scale.x);
  expect(rings.geometry).toBe(overview);
  inspectLinkedNode('2', true);
  expect(node('2').alpha).toBe(1);
  expect(node('4').alpha).toBeLessThan(1);
  closeInspection();
  expect(uniforms.uFocusedRing).toBe(1);
  expect(node('4').alpha).toBe(1);
  expect(node('2').alpha).toBeLessThan(1);
  resize(390, 844);
  expect(useStore.getState().searchCursor).toBe(1);
  s.clearSearch();
  viewport.update(500);
  expect(viewport.scale.x).toBeCloseTo(ctx.treeFitScale);
  expect(rings.visible).toBe(false);
});

it('unlocks a gated ascendancy node, then removes its hit target and search result on switching back', async () => {
  const data = tree();
  const { ctx, node, switchAscendancy } = await mountScene(data);
  const main = node('2');
  const backdrop = () => (ctx.backdropLayer!.children[0] as Sprite).texture.label;
  expect(backdrop()).toBe('classWitch:Class0');
  switchAscendancy('Witch1');
  expect(backdrop()).toBe('classWitch:Class1');
  const gated = node('11');
  expect(gated.cursor).toBe('help');
  expect(gated.alpha).toBeLessThan(1);
  const s = useStore.getState();
  s.requestNodeAllocation('2', data);
  expect(gated.alpha).toBe(1);
  expect(gated.cursor).toBe('pointer');
  s.requestNodeAllocation('11', data);
  expect(useStore.getState().allocation.shared.has('11')).toBe(true);
  commitSearch('life bonus', data);
  expect(useStore.getState().searchMatches).toEqual(['11']);
  switchAscendancy(null);
  expect(gated.destroyed).toBe(true);
  expect(ctx.nodeWraps.has('11')).toBe(false);
  expect(node('2')).toBe(main);
  expect(backdrop()).toBe('classWitch:Class0');
  expect([...useStore.getState().allocation.shared]).toEqual(['2']);
  commitSearch('life bonus', data);
  expect(useStore.getState().searchMatches).toEqual([]);
});

it('reveals only the previewed Warband and returns to the resized overview without spending points', async () => {
  // Two positionless options unlock different passives occupying the same slot.
  const slot = { ascendancyId: 'Witch1', x: 3500, y: 3000, icon: 'passive' };
  const data = tree({
    '12': { variantParent: '11', ascendancyId: 'Witch1' },
    '13': { variantParent: '11', ascendancyId: 'Witch1' },
    '14': { ...slot, unlockConstraint: { nodes: [12] } },
    '15': { ...slot, unlockConstraint: { nodes: [13] } },
  });
  const { ctx, viewport, node, resize } = await mountScene(data, 'Witch1');
  const before = useStore.getState().allocation;
  expect(node('14').visible).toBe(false);
  expect(node('15').visible).toBe(false);
  useStore.getState().setHovered({ nodeKey: '11', inputType: 'keyboard', clientX: 0, clientY: 0 });
  useStore.setState({ variantPreview: '12' });
  expect(node('14').visible).toBe(true);
  expect(node('15').eventMode).toBe('none');
  expect(viewport.scale.x).toBeGreaterThan(ctx.treeFitScale);
  resize(390, 844);
  useStore.setState({ variantPreview: '13' });
  expect(node('14').eventMode).toBe('none');
  expect(node('15').visible).toBe(true);
  const point = node('15').getGlobalPosition();
  expect(point.x).toBeCloseTo(viewport.screenWidth / 2);
  expect(point.y).toBeGreaterThan(0);
  expect(point.y).toBeLessThan(viewport.screenHeight / 2);
  useStore.setState({ variantPreview: null });
  expect(node('15').visible).toBe(false);
  expect(viewport.scale.x).toBeCloseTo(ctx.treeFitScale);
  expect(useStore.getState().allocation).toBe(before);
  expect(useStore.getState().past).toHaveLength(0);
});

it('keeps a jewel preview clear of the panel and removes its rings on close', async () => {
  const data = tree();
  // Leave room for the viewport to centre the socket without hitting the world clamp.
  data.min_x = -4000;
  data.max_y = 4000;
  const { ctx, node, viewport } = await mountScene(data);
  const layer = ctx.jewelOverlay!;
  const socket = node('6');
  const s = useStore.getState();
  s.setHovered({ nodeKey: '6', inputType: 'mouse', clientX: 0, clientY: 0 });
  const radii = [...layer.children];
  expect(radii).toHaveLength(3);
  const preview = { socket: '6', leader: 'Medved', highlights: [], focus: 0, bottom: 0, left: 300 } as const;
  useStore.setState({ jewelPreview: preview });
  viewport.update(500);
  expect(radii.every(ring => ring.destroyed)).toBe(true);
  const [marker, ring] = layer.children;
  expect((marker!.children[1] as Sprite).texture.label).toBe('frame:JewelFrameAllocated');
  expect(ring).toBeInstanceOf(Graphics);
  for (const nodeKey of ['2', '3', '6']) {
    s.setHovered({ nodeKey, inputType: 'mouse', clientX: 0, clientY: 0 });
    expect(layer.children[0]).toBe(marker);
    expect(layer.children[1]).toBe(ring);
  }
  expect(socket.getGlobalPosition().x).toBeCloseTo((viewport.screenWidth + preview.left) / 2);
  useStore.setState({ jewelPreview: { ...preview, left: 0, bottom: 200 } });
  viewport.update(500);
  expect(socket.getGlobalPosition().x).toBeCloseTo(viewport.screenWidth / 2);
  expect(socket.getGlobalPosition().y).toBeCloseTo((viewport.screenHeight - 200) / 2);
  s.dismissInspection();
  expect(layer.children).toHaveLength(2);
  useStore.setState({ jewelPreview: null });
  expect(layer.children).toHaveLength(0);
  expect(useStore.getState().allocation.shared.size).toBe(0);
  expect(useStore.getState().jewel).toBe(s.jewel);
});

it('keeps a saved marker through ordinary hovers and shows the radius only on its socket', async () => {
  const { ctx } = await mountScene(tree());
  const layer = ctx.jewelOverlay!;
  const hover = (nodeKey: string) => useStore.getState().setHovered({ nodeKey, inputType: 'mouse', clientX: 0, clientY: 0 });
  useStore.setState({ jewel: { socket: '6', leader: 'Amanamu', seed: 79 } });
  const marker = layer.children[0]!;
  hover('2');
  hover('3');
  expect(layer.children[0]).toBe(marker);
  const rings = () => (layer.children[1] as Graphics).context.instructions.length;
  expect(rings()).toBe(0);
  hover('6');
  expect(rings()).toBeGreaterThan(0);
  hover('2');
  expect(rings()).toBe(0);
});
