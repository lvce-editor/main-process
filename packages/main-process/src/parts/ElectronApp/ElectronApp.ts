import { app } from 'electron'

export const quit = () => {
  app.quit()
}

export const on = (event, listener) => {
  app.on(event, listener)
}

export const whenReady = () => {
  return app.whenReady()
}

export const appendCommandLineSwitch = (commandLineSwitch: string, value?: string) => {
  app.commandLine.appendSwitch(commandLineSwitch, value)
}

export const getCommandLineSwitchValue = (commandLineSwitch) => {
  return app.commandLine.getSwitchValue(commandLineSwitch)
}

export const relaunch = (options) => {
  app.relaunch(options)
}

export const exit = (code) => {
  app.exit(code)
}

export const isPackagedDeb = () => {
  return app.isPackaged && process.platform === 'linux' && !process.env.APPIMAGE
}
