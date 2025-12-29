const clampByte = (value: number) => Math.max(0, Math.min(255, value))

const hashString = (input: string) => {
  let hash = 0
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(i)
    hash |= 0
  }
  return hash
}

export const colorFromString = (input: string, alpha = 0.9) => {
  const hash = hashString(input)
  const r = clampByte((hash & 0xff0000) >> 16)
  const g = clampByte((hash & 0x00ff00) >> 8)
  const b = clampByte(hash & 0x0000ff)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}


