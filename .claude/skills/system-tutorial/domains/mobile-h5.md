# 移动端 H5 / 小程序 Web-View 专用约束

## 核心风险

Viewport 适配、touch 事件、软键盘弹出、底部固定栏、下拉刷新、上拉加载。

## 专用规则

### 1. Viewport 与分辨率

- 必须根据目标机型设置 `metadata.resolution`，常见取值：
  - iPhone 14 / 15：`390x844`
  - iPhone SE / 小屏：`375x667`
  - iPhone 14 Pro Max：`430x932`
- Playwright 的 viewport、Remotion 的 resolution、`tutorial.yaml` 的 `metadata.resolution` 三者必须一致。
- 如果用户没有指定机型，默认按 `390x844` 生成，并告知用户。

### 2. Touch 事件

- 优先使用 Playwright 的 `tap` / `swipe` 而不是 `click`，避免桌面端的 hover 状态残留。
- 滑动手势必须给定起点/终点坐标，并预留惯性滚动时间。
- 长按、双指缩放等复杂手势需要拆成多个基础 touch 动作，并在中间插入 `wait`。

### 3. 软键盘

- `input` 聚焦后必须 `wait` 软键盘弹出时间（约 300–500ms）。
- 输入完成后先 `blur` 再点击下一步，避免键盘遮挡目标元素。
- 如果页面在键盘弹出时会整体上推，必须等布局稳定后再进行点击。

### 4. 底部固定按钮

- 点击前确保元素可见，必要时先 `scroll_into_view_if_needed`。
- 注意底部安全区（safe-area-inset-bottom），避免坐标点进黑条里。

### 5. 下拉刷新 / 上拉加载

- 把刷新/加载动作和结果获取拆成两个 step，中间插入 `wait_for_selector` 或固定等待。
- 下拉刷新必须模拟真实的下拉-停顿-松手过程，不能一次性划到底。

### 6. 小程序 Web-View 限制

- 如果目标环境是微信小程序 Web-View，需确认是否允许外部资源加载、微信支付浮层、登录态同步等。
- 涉及微信授权（如获取手机号）的步骤无法通过 Playwright 自动化，应改为 OBS 手动录制。
