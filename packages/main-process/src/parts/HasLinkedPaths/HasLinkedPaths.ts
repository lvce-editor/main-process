import { argv } from '../Argv/Argv.ts'

// Matches the shared process, which reads linked packages from --link arguments.
const isLinkArgument = (argument: string): boolean => {
  return argument === '--link' || argument.startsWith('--link=')
}

export const hasLinkedPaths = (args: readonly string[] = argv): boolean => {
  return args.some(isLinkArgument)
}
