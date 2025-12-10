import { Color } from "@angular-material-components/color-picker";

function generateRandomHexColor(): string {
  const hex = Math.floor(Math.random() * 0xFFFFFF).toString(16);
  return '#' + ('000000' + hex).slice(-6);
}

export function generateRandomColor(): Color {
  const startHex = generateRandomHexColor()
  const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
  const hex = startHex.replace(shorthandRegex, (m, r, g, b) => {
    return r + r + g + g + b + b;
  });
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? new Color (parseInt(result[1], 16), 
  parseInt(result[2], 16), 
  parseInt(result[3], 16)
  ) : new Color(1, 1, 1);
}    