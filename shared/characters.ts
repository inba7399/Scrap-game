/** The six racers. Each has one gadget; everything else about them is equal. */
export type GadgetId = 'flutter' | 'piston' | 'magpaw' | 'coil' | 'plate' | 'burner';

export interface CharacterDef {
  id: string; name: string; animal: string; gadget: GadgetId; gadgetName: string; gadgetHelp: string; color: string;
}

export const CHARACTERS: CharacterDef[] = [
  { id: 'rooster', name: 'Captain Cluck', animal: 'Rooster', gadget: 'flutter', gadgetName: 'Flutter Pack', gadgetHelp: 'Hold in the air to float down slowly.', color: '#e8503a' },
  { id: 'horse', name: 'Dobbin Diesel', animal: 'Horse', gadget: 'piston', gadgetName: 'Piston Kick', gadgetHelp: 'Burst forward in a straight line.', color: '#b8682e' },
  { id: 'raccoon', name: 'Rusty Fingers', animal: 'Raccoon', gadget: 'magpaw', gadgetName: 'Mag Paw', gadgetHelp: 'Hold beside a wall to stick to it.', color: '#4c7bb0' },
  { id: 'frog', name: 'Sir Ribbolt', animal: 'Frog', gadget: 'coil', gadgetName: 'Coil Legs', gadgetHelp: 'On the ground: one very high jump.', color: '#6cb43c' },
  { id: 'pangolin', name: 'Tin Lizzie', animal: 'Pangolin', gadget: 'plate', gadgetName: 'Scrap Plate', gadgetHelp: 'Always on: survives one hit each round.', color: '#c9a24b' },
  { id: 'badger', name: 'Weldon Stripe', animal: 'Badger', gadget: 'burner', gadgetName: 'Burner Boots', gadgetHelp: 'A second jump in the air.', color: '#8d7bd6' },
];
export const charIndex = (id: string) => Math.max(0, CHARACTERS.findIndex((c) => c.id === id));
