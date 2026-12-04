import minimist from 'minimist'
import * as CliCommandType from '../CliCommandType/CliCommandType.ts'

export interface CliArguments {
  _: readonly (string | number)[]
  readonly 'cpu-profile-dir'?: string
  readonly [option: string]: unknown
}

export const parseCliArgs = (argv: readonly string[]): CliArguments => {
  const CLI_OPTIONS = {
    alias: {
      reuse: 'r',
      version: 'v',
    },
    boolean: [
      'cpu-profile',
      CliCommandType.Version,
      CliCommandType.Help,
      CliCommandType.Wait,
      CliCommandType.Wait10Seconds,
      CliCommandType.BuiltinSelfTest,
      CliCommandType.Web,
      CliCommandType.SandBox,
      CliCommandType.Reuse,
    ],
    default: {
      sandbox: true,
    },
    string: [CliCommandType.Prompt, 'open', 'cpu-profile-dir'],
  }
  const relevantArgv = argv.slice(1)
  const parsedArgs: CliArguments = minimist(relevantArgv, CLI_OPTIONS)
  // TODO tree-shake this out
  if (argv[0].endsWith('dist/electron') || argv[0].endsWith('dist\\electron.exe')) {
    parsedArgs._ = parsedArgs._.slice(1)
  }
  return parsedArgs
}
