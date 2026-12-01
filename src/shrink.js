import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

// מקטין את הצילום לפני השליחה: תמונה של 12 מגה-פיקסל עולה לאט ונקראת לאט.
// 3072 פיקסלים בצד הארוך: מספיק לכתב יד קטן בדף שלם.
const MAX = 3072;

export async function shrinkToBase64(asset) {
  const { uri, width = 0, height = 0 } = asset;
  const ctx = ImageManipulator.manipulate(uri);
  if (width >= height && width > MAX) ctx.resize({ width: MAX });
  else if (height > width && height > MAX) ctx.resize({ height: MAX });
  else if (!width && !height) ctx.resize({ width: MAX });
  const img = await ctx.renderAsync();
  const out = await img.saveAsync({ compress: 0.75, format: SaveFormat.JPEG, base64: true });
  return out.base64;
}
