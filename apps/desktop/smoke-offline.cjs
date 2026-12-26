// Test-only preload. The desktop bridge uses loopback HTTP. Fail the smoke
// run even if the app catches an attempted outbound TCP connection.
const { Socket } = require('node:net')
const connect = Socket.prototype.connect
Socket.prototype.connect = function (...args) {
  const options = Array.isArray(args[0]) ? args[0][0] : args[0]
  const host = typeof options === 'object' ? options.host : args[1]
  if (host !== '127.0.0.1' && host !== '::1') {
    process.exitCode = 1
    throw new Error('Unexpected network connection during the offline smoke test')
  }
  return connect.apply(this, args)
}
