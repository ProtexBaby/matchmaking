const actions = require('./actionHandlers');
const { getClient } = require('../services/clientService');

const handleMessage = async (ws, message) => {
    let data
    try {
        data = JSON.parse(message)
    } catch (err) {
        console.error('❌ Invalid JSON:', err.message);
        return ws.send('Invalid message format');
    }

    const clientInfo = getClient(ws)
    const handler = actions[data.action]

    if (!handler) {
        return ws.send(JSON.stringify({ action: 'error', message: `Unknown action: ${data.action}` }))
    }
    try {
        await handler(ws, data, clientInfo) // async/sync handler
    } catch (err) {
        console.error('❌ Error in handleMessage:', err.message);
        ws.send(JSON.stringify({ action: 'error', message: err.message }));
    }
}

module.exports = { handleMessage }