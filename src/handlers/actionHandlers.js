const { updateClient, getClient, removeClient } = require('../services/clientService');
const { createRoom, updateRoomListByPlayer, killPort, joinRoom, exitRoom, updateRoomStatus } = require('../services/roomService');
const { clients } = require('../utils/utils');

const actions = {
    set_name: async (ws, data, clientInfo) => {
        if (!clients.has(ws) || !data.message?.name) {
            return ws.send('Client not found');
        }
        if (clientInfo.id !== data.message.id) {
            return ws.send('ID mismatch');
        }

        updateClient(ws, { name: data.message.name });
        console.log(`set_name: ${data.message.name}`);
        ws.send(JSON.stringify({ action: 'name_set', message: getClient(ws) }));
    },

    setup_server: (ws, data) => {
        console.log(`setup_session: ${data.message.name}`)
        removeClient(ws)
    },

    server_killport: async (ws, data) => {
        console.log(`server killPort ${data.message.name}`)
        await killPort(Number(data.message.name));
    },

    create_room: async (ws, data, clientInfo) => {
        if (!clients.has(ws)) {
            return ws.send('Create room fail');
        }
        await createRoom(ws, data, clientInfo);
    },

    get_rooms: async (ws) => {
        updateRoomListByPlayer(ws);
    },

    join_room: async (ws, data) => {
        if (!data.message.roomId || !clients.has(ws))
            return ws.send('Room Join fail')
        joinRoom(ws, data.message.roomId)
    },

    update_room_status: (ws, data) => {
        if (!data.message.roomId || !clients.has(ws))
            return ws.send('Room not found')
        updateRoomStatus(ws, data.message.roomId, data.message.name)
    },

    exit_room: async (ws, data, clientInfo) => {
        if (!clients.has(ws))
            return ws.send('client not found')
        if (!clientInfo.roomId)
            return ws.send('Invalid room id')

        exitRoom(ws, clientInfo)
    },
};

module.exports = actions;
