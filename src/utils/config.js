//const path = require('path');
require('dotenv').config()

//const serverPath = path.resolve(process.env.serverPath);
// module.exports = {
//     port: process.env.port,
//     serverPath
// }

module.exports = {
    port: process.env.port,
    serverPath:  process.env.serverPath,
    // serverPort:  process.env.serverPort,
    // serverPath: serverPath,
    port_server_start : process.env.port_server_start,
    port_server_end : process.env.port_server_end,
};