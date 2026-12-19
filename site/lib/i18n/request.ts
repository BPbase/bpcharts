import { getRequestConfig } from 'next-intl/server'
import { locale } from './routing'

export default getRequestConfig(async () => ({
  locale,
  messages: (await import('../../messages/zh.json')).default,
}))
