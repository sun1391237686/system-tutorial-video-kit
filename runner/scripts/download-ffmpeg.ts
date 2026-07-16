import fs from 'fs';
import path from 'path';
import https from 'https';
import { execSync } from 'child_process';

const PROJECT_ROOT = path.join(__dirname, '..', '..');
const FFMPEG_DIR = path.join(PROJECT_ROOT, 'ffmpeg');
const ZIP_PATH = path.join(PROJECT_ROOT, 'ffmpeg-download.zip');
const EXTRACT_DIR = path.join(PROJECT_ROOT, 'ffmpeg-download-extract');
const DOWNLOAD_URL = 'https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip';

function downloadFile(url: string, dest: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https
      .get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (response) => {
        if (response.statusCode === 301 || response.statusCode === 302) {
          const location = response.headers.location;
          if (location) {
            downloadFile(location, dest).then(resolve).catch(reject);
            return;
          }
        }
        if (response.statusCode !== 200) {
          reject(new Error(`下载失败，HTTP ${response.statusCode}: ${url}`));
          return;
        }
        response.pipe(file);
        file.on('finish', () => {
          file.close();
          resolve();
        });
      })
      .on('error', reject);
  });
}

function findFfmpegExe(dir: string): string | null {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const found = findFfmpegExe(fullPath);
      if (found) return found;
    } else if (entry.name === 'ffmpeg.exe') {
      return fullPath;
    }
  }
  return null;
}

async function main() {
  if (process.platform !== 'win32') {
    console.error('本脚本仅支持 Windows 自动下载。');
    console.error('其他系统请自行安装 FFmpeg 并复制可执行文件到项目根目录 ffmpeg/ 下。');
    process.exit(1);
  }

  fs.mkdirSync(FFMPEG_DIR, { recursive: true });

  const existingExe = path.join(FFMPEG_DIR, 'ffmpeg.exe');
  if (fs.existsSync(existingExe)) {
    console.log(`FFmpeg 已存在: ${existingExe}`);
    return;
  }

  console.log('正在下载 FFmpeg...');
  await downloadFile(DOWNLOAD_URL, ZIP_PATH);

  console.log('正在解压...');
  fs.mkdirSync(EXTRACT_DIR, { recursive: true });
  execSync(
    `powershell -Command "Expand-Archive -Path '${ZIP_PATH}' -DestinationPath '${EXTRACT_DIR}' -Force"`,
    { stdio: 'inherit' }
  );

  const ffmpegExe = findFfmpegExe(EXTRACT_DIR);
  if (!ffmpegExe) {
    throw new Error('解压后未找到 ffmpeg.exe');
  }

  const binDir = path.dirname(ffmpegExe);
  for (const file of fs.readdirSync(binDir)) {
    if (file.endsWith('.exe')) {
      fs.copyFileSync(path.join(binDir, file), path.join(FFMPEG_DIR, file));
    }
  }

  fs.rmSync(ZIP_PATH, { force: true });
  fs.rmSync(EXTRACT_DIR, { recursive: true, force: true });

  console.log(`✅ FFmpeg 已安装到: ${FFMPEG_DIR}`);
  console.log(`   ${execSync(`"${path.join(FFMPEG_DIR, 'ffmpeg.exe')}" -version`).toString().split('\n')[0]}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
