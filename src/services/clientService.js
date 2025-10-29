const { generateId, clients } = require("../utils/utils");

function addClient(ws) {
    const clientInfo = {
        id: generateId(),
        name: 'Player-' + generateId(),
        status: false,
        roomId: ''
    }
    clients.set(ws, clientInfo)
    return clientInfo
}

function getClient(ws) {
    return clients.get(ws)
}

function updateClient(ws, updateData) {
    const client = clients.get(ws) || {}
    clients.set(ws, {...client, ...updateData})
}

function removeClient(ws) {
    clients.delete(ws)
}

module.exports = { addClient, getClient, updateClient, removeClient }