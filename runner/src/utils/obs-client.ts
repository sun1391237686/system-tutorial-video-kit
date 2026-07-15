import OBSWebSocket from 'obs-websocket-js';

export interface ObsConnectionConfig {
  url?: string;
  password?: string;
}

export async function createObsClient(config?: ObsConnectionConfig): Promise<OBSWebSocket> {
  const url = config?.url ?? process.env.OBS_WS_URL ?? 'ws://127.0.0.1:4455';
  const password = config?.password ?? process.env.OBS_WS_PASSWORD ?? '';

  const obs = new OBSWebSocket();
  await obs.connect(url, password);
  return obs;
}

export async function switchScene(obs: OBSWebSocket, sceneName?: string): Promise<void> {
  if (!sceneName) return;
  await obs.call('SetCurrentProgramScene', { sceneName });
}

export async function startRecording(obs: OBSWebSocket): Promise<void> {
  await obs.call('StartRecord');
}

export async function stopRecording(obs: OBSWebSocket): Promise<{ outputPath: string }> {
  const result = await obs.call('StopRecord');
  return result as { outputPath: string };
}

export async function setSourceVisible(
  obs: OBSWebSocket,
  sourceName: string,
  visible: boolean
): Promise<void> {
  await obs.call('SetSceneItemEnabled', {
    sceneName: await getCurrentScene(obs),
    sceneItemId: await getSceneItemId(obs, await getCurrentScene(obs), sourceName),
    sceneItemEnabled: visible,
  });
}

async function getCurrentScene(obs: OBSWebSocket): Promise<string> {
  const result = await obs.call('GetCurrentProgramScene');
  return result.currentProgramSceneName as string;
}

async function getSceneItemId(
  obs: OBSWebSocket,
  sceneName: string,
  sourceName: string
): Promise<number> {
  const result = await obs.call('GetSceneItemId', {
    sceneName,
    sourceName,
  });
  return result.sceneItemId as number;
}
