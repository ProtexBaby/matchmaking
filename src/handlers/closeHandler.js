const { getClient, removeClient } = require("../services/clientService");
const { exitRoom } = require("../services/roomService")

function handleClose(ws) {
    const client = getClient(ws)
    if (client) {
        console.log('❌ Player disconnected');
        exitRoom(ws, client)
    }
    else {
        console.log(`session remove from client`)
    }
    removeClient(ws)
}

module.exports = { handleClose }