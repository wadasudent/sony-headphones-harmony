import { common } from '@kit.AbilityKit';
import { util } from '@kit.ArkTS';
import { fileIo, picker } from '@kit.CoreFileKit';

export async function saveCompatibilityReport(context: common.UIAbilityContext, report: string): Promise<boolean> {
  const options = new picker.DocumentSaveOptions();
  options.newFileNames = ['索尼耳机兼容性报告.txt'];
  const uris = await new picker.DocumentViewPicker(context).save(options);
  if (!uris[0]) {
    return false;
  }

  const bytes = new util.TextEncoder().encodeInto(report);
  const file = await fileIo.open(uris[0], fileIo.OpenMode.READ_WRITE | fileIo.OpenMode.TRUNC);
  try {
    let written = 0;
    while (written < bytes.byteLength) {
      const remaining = bytes.buffer.slice(bytes.byteOffset + written, bytes.byteOffset + bytes.byteLength);
      const count = await fileIo.write(file.fd, remaining);
      if (count <= 0) {
        throw new Error('报告写入未完成');
      }
      written += count;
    }
    return true;
  } finally {
    await fileIo.close(file);
  }
}
