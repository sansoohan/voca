// 저장된 순서에 없는 새 단어는 뒤에 추가한다. 이미 삭제된 번호와 중복 번호는 건너뛴다.
export function applyOrder(indices: number[], order: number[] | null) {
  if (!order?.length) return indices;
  const remaining = new Set(indices);
  const ordered: number[] = [];
  for (const i of order) {
    if (remaining.delete(i)) ordered.push(i);
  }
  for (const i of remaining) ordered.push(i);
  return ordered;
}

export function shuffledCopy<T>(items: T[]) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
