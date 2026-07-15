import { Config } from "@remotion/cli/config";

Config.setLogLevel("verbose");
Config.setVideoBitrate("20M");
Config.setBrowserExecutable(
  "../chrome-headless-shell-win64/chrome-headless-shell.exe"
);
