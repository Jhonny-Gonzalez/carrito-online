/* js/monitor.js */

document.addEventListener('DOMContentLoaded', () => {
    
    // --- 1. CONFIGURACIÓN ---
    const WS_URL = 'ws://52.87.23.14:5500/ws';

    // --- 2. SELECCIÓN DE ELEMENTOS ---
    const boxLastMove = document.getElementById('log-last-move');
    const boxLast10Moves = document.getElementById('log-last-10-moves');
    const boxLast20Demos = document.getElementById('log-last-20-demos');
    const boxLastObstacle = document.getElementById('log-last-obstacle');
    const boxLast10Obstacles = document.getElementById('log-last-10-obstacles');
    
    // Función auxiliar para mostrar JSON en los textareas
    const updateBox = (element, data) => {
        if (element) {
            // Si data es null o undefined, mostrar mensaje vacío
            if (data === null || data === undefined) {
                element.value = "(No hay datos disponibles)";
                return;
            }
            
            // Si es un array vacío
            if (Array.isArray(data) && data.length === 0) {
                element.value = "(No hay datos disponibles)";
                return;
            }
            
            // Si es un objeto vacío
            if (typeof data === 'object' && Object.keys(data).length === 0) {
                element.value = "(No hay datos disponibles)";
                return;
            }
            
            // Formatea el JSON con 2 espacios de sangría
            element.value = JSON.stringify(data, null, 2); 
        }
    };
    
    // --- 3. LÓGICA DE WEBSOCKET (PUSH) ---
    
    function connectWebSocket() {
        console.log('Iniciando conexión WebSocket...');
        
        const socket = new WebSocket(WS_URL);

        // Evento: Se ejecuta cuando la conexión se abre
        socket.onopen = () => {
            console.log('Conectado al servidor WebSocket.');
            // Opcional: puedes mostrar un estado "Conectado" temporal
            setTimeout(() => {
                if (boxLastMove.value === '') boxLastMove.value = "Esperando eventos...";
                if (boxLast10Moves.value === '') boxLast10Moves.value = "Esperando eventos...";
                if (boxLast20Demos.value === '') boxLast20Demos.value = "Esperando eventos...";
                if (boxLastObstacle.value === '') boxLastObstacle.value = "Esperando eventos...";
                if (boxLast10Obstacles.value === '') boxLast10Obstacles.value = "Esperando eventos...";
            }, 1000);
        };

        // Evento: Se ejecuta cuando se recibe un mensaje PUSH
        socket.onmessage = (event) => {
            console.log('Mensaje WebSocket recibido:', event.data);
            const message = JSON.parse(event.data);

            // Movimientos
            if (message.event === 'update_last_movement') {
                console.log('Evento "update_last_movement" recibido');
                updateBox(boxLastMove, message.data);
            }

            if (message.event === 'update_movement_history') {
                console.log('Evento "update_movement_history" recibido');
                updateBox(boxLast10Moves, message.data);
            }
            
            // Demos
            if (message.event === 'update_demo_list') {
                console.log('Evento "update_demo_list" recibido');
                updateBox(boxLast20Demos, message.data);
            }
            
            // --- ¡NUEVOS EVENTOS PARA OBSTÁCULOS! ---
            if (message.event === 'update_last_obstacle') {
                console.log('Evento "update_last_obstacle" recibido');
                updateBox(boxLastObstacle, message.data);
            }

            if (message.event === 'update_obstacle_history') {
                console.log('Evento "update_obstacle_history" recibido');
                updateBox(boxLast10Obstacles, message.data);
            }
        };

        // Evento: Se ejecuta si la conexión se cierra
        socket.onclose = (event) => {
            console.log('WebSocket desconectado. Intentando reconectar en 3 segundos...');
            updateBox(boxLastMove, { error: "Desconectado - Reconectando..." });
            updateBox(boxLast10Moves, { error: "Desconectado - Reconectando..." });
            updateBox(boxLast20Demos, { error: "Desconectado - Reconectando..." });
            updateBox(boxLastObstacle, { error: "Desconectado - Reconectando..." });
            updateBox(boxLast10Obstacles, { error: "Desconectado - Reconectando..." });
            
            setTimeout(connectWebSocket, 3000);
        };

        // Evento: Se ejecuta si hay un error de conexión
        socket.onerror = (error) => {
            console.error('Error de WebSocket:', error);
        };
    }

    // --- 4. INICIAR LA APLICACIÓN ---
    connectWebSocket();
    
    // --- 5. OPCIONAL: Función para limpiar todos los logs ---
    window.clearLogs = function() {
        if (confirm('¿Estás seguro de que quieres limpiar todos los logs?')) {
            updateBox(boxLastMove, null);
            updateBox(boxLast10Moves, null);
            updateBox(boxLast20Demos, null);
            updateBox(boxLastObstacle, null);
            updateBox(boxLast10Obstacles, null);
        }
    };
});