import { Config } from "@remotion/cli/config";
// Software WebGL so renders work on machines without a GPU.
Config.setChromiumOpenGlRenderer("swangle");
Config.setVideoImageFormat("jpeg");
