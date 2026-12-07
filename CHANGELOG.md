# Changes / 更新记录

## 0.5.2

### English

- Fixed the battery percentage and listening mode labels on the home screen so they update as the headset reports changes.
- Automatic refresh now reads only battery, codec, and listening mode. Manual refresh still reads the full status, including EQ.
- Removed an unused field from widget data and redundant phone layout code.

### 简体中文

- 修复首页电量百分比和聆听模式偶尔停留在旧值的问题，文字会随耳机上报更新。
- 自动刷新只查询电量、编码和聆听模式。手动刷新仍会读取均衡器等完整状态。
- 清理桌面卡片未使用的字段和首页多余的布局分支。

## 0.5.1

### English

- WH-1000XM6 remaining runtime and drain trends are available for testing. The app estimates runtime from local battery readings under the same codec and listening mode. Reading and sample collection have been verified on a HarmonyOS phone. Estimate accuracy is still being evaluated.
- In **More → Device information**, preview a compatibility report with the headset's model, firmware, reported capabilities, and observed readings. Save it as a text file or share it through the system share sheet.

### 简体中文

- WH-1000XM6 新增剩余续航估算和耗电趋势，标记为「验证中」。估算使用相同编码和聆听模式下的本地电量记录。已在鸿蒙手机上确认电量读取和开始采样，预测精度仍在验证。
- 在「更多 → 设备信息」预览兼容性报告，查看型号、固件、耳机上报的能力和实际读数。可保存为文本或通过系统分享。

## 0.5.0

### English

- WH-1000XM6 controls include noise canceling and ambient sound mode selection, a 10-band EQ, and battery, firmware, and codec readings.
- The app can automatically pick up an already connected Sony headset on launch. Home screen widgets show battery and listening mode while connected and hide readings after disconnect.
- Left earbud, right earbud, and case battery display added for supported MDR V2 headsets. WF-1000XM5 readings were verified by packet replay. HarmonyOS hardware testing is pending.
- Phone and tablet layouts support light, dark, or system appearance and four accent colors.

### 简体中文

- WH-1000XM6 可切换降噪与环境声、调整十段均衡器，并查看电量、固件版本和当前编码。
- 打开应用时可自动接入系统已连接的索尼耳机。桌面卡片显示电量和聆听模式，断链后隐藏读数。
- 支持上报分耳电量的 MDR V2 耳机可分别显示左耳、右耳和充电盒电量。WF-1000XM5 已验证报文解析，鸿蒙真机待测。
- 手机和平板界面提供浅色、深色、跟随系统三种模式和四种强调色。
