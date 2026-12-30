import { dialog } from 'electron'
import * as HasPackageChanged from '../HasPackageChanged/HasPackageChanged.ts'
import * as RestartApplication from '../RestartApplication/RestartApplication.ts'

let isPromptOpen = false

const promptRestart = async (): Promise<void> => {
  if (isPromptOpen) {
    return
  }
  isPromptOpen = true
  try {
    const canRelaunch = RestartApplication.canRelaunch()
    const { response } = await dialog.showMessageBox({
      buttons: [canRelaunch ? 'Restart' : 'Quit', 'Cancel'],
      cancelId: 1,
      defaultId: 0,
      detail: canRelaunch ? 'Restart the application to open new windows.' : 'Quit the running application, then start it again to open new windows.',
      message: 'The application has been updated',
      noLink: true,
      type: 'info',
    })
    if (response === 0) {
      RestartApplication.restart()
    }
  } finally {
    isPromptOpen = false
  }
}

// A process that is still running after its package was updated cannot open new
// windows, because the files they load have been replaced or removed.
export const handleOutdatedPackage = async (): Promise<boolean> => {
  if (!HasPackageChanged.hasPackageChanged()) {
    return false
  }
  await promptRestart()
  return true
}
