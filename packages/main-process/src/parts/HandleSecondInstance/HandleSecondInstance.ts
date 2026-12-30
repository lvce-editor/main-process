import * as Cli from '../Cli/Cli.ts'
import * as HandleElectronReady from '../HandleElectronReady/HandleElectronReady.ts'
import * as OutdatedPackage from '../OutdatedPackage/OutdatedPackage.ts'
import * as ParseCliArgs from '../ParseCliArgs/ParseCliArgs.ts'
import * as ReuseAppWindow from '../ReuseAppWindow/ReuseAppWindow.ts'

export const handleSecondInstance = async (
  event,
  commandLine,
  workingDirectory,
  additionalData, // additionalData is the actual process.argv https://github.com/electron/electron/pull/30891
) => {
  const parsedArgs = ParseCliArgs.parseCliArgs(additionalData)
  const moduleId = Cli.canHandleFastCliArgs(parsedArgs)
  await Cli.handleFastCliArgs(moduleId, parsedArgs) // TODO don't like the side effect here
  if (parsedArgs.reuse && (await ReuseAppWindow.reuseAppWindow(parsedArgs, workingDirectory))) {
    return
  }
  if (!parsedArgs.reuse && (await ReuseAppWindow.openFileInAppWindow(parsedArgs, workingDirectory))) {
    return
  }
  if (await OutdatedPackage.handleOutdatedPackage()) {
    return
  }
  await HandleElectronReady.handleReady(parsedArgs, workingDirectory)
}
