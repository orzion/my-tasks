import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

// מכין את הצילום לשליחה:
// 1) הדף המלא, מוקטן ל-3072 פיקסלים בצד הארוך (צילום של 12 מגה-פיקסל עולה ונקרא לאט)
// 2+3) החצי הימני והחצי השמאלי בהגדלה — כך כתב יד קטן נקרא הרבה יותר טוב
const MAX = 3072;

async function render(uri, crop) {
  const ctx = ImageManipulator.manipulate(uri);
  if (crop) ctx.crop(crop);
  const w = crop ? crop.width : 0;
  const h = crop ? crop.height : 0;
  if (!crop || w > MAX || h > MAX) ctx.resize(w >= h ? { width: MAX } : { height: MAX });
  const img = await ctx.renderAsync();
  const out = await img.saveAsync({ compress: 0.8, format: SaveFormat.JPEG, base64: true });
  return out.base64;
}

export async function prepareImages(asset) {
  const { uri, width = 0, height = 0 } = asset;
  const full = await render(uri, null);
  if (!width || !height) return [full];
  try {
    const half = Math.round(width / 2);
    const overlap = Math.round(width * 0.06); // חפיפה קטנה כדי לא לחתוך מילה באמצע
    const right = await render(uri, { originX: half - overlap, originY: 0, width: width - half + overlap, height });
    const left = await render(uri, { originX: 0, originY: 0, width: half + overlap, height });
    return [full, right, left];
  } catch {
    return [full];
  }
}
