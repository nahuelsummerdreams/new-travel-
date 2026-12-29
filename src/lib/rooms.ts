export const roomType: Record<number, string> = { 1: "Individual", 2: "Doble", 3: "Triple", 4: "Cuádruple" };
export const roomName = (capacity: number) => roomType[capacity] ?? `${capacity} camas`;
