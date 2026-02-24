const API_URL = 'http://localhost:3000/atracciones';

document.addEventListener('DOMContentLoaded', () => {
    fetchAttractions();

    // Configurar el form submit preventDefault y manejador
    document.getElementById('attractionForm').addEventListener('submit', handleFormSubmit);
});

// GET: Obtener todas las atracciones
async function fetchAttractions() {
    showLoading(true);
    try {
        const response = await fetch(API_URL);
        if (!response.ok) throw new Error('Error al obtener los datos');

        const data = await response.json();
        renderAttractions(data);
    } catch (error) {
        console.error('Error:', error);
        mostrarMensaje('No se pudo conectar con el servidor (JSON Server).', 'error');
    } finally {
        showLoading(false);
    }
}

// Renderizar tarjetas en el grid
function renderAttractions(attractions) {
    const grid = document.getElementById('attractionsGrid');
    grid.innerHTML = ''; // Limpiar grilla

    if (attractions.length === 0) {
        grid.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-ghost"></i>
                <h3>No hay atracciones</h3>
                <p>Aún no has registrado ninguna atracción en el parque.</p>
            </div>
        `;
        return;
    }

    attractions.forEach(attr => {
        const estadoClass = getEstadoClass(attr.estado);
        const catClass = getCategoriaClass(attr.categoria);

        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
            <div class="card-header">
                <div>
                    <h3 class="card-title">${attr.nombre}</h3>
                    <span class="card-id">ID: ${attr.id}</span>
                </div>
                <div class="card-actions">
                    <button class="btn-action edit" onclick="editAttraction('${attr.id}')" title="Editar">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="btn-action delete" onclick="deleteAttraction('${attr.id}')" title="Eliminar">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            </div>
            
            <div class="card-body">
                <div class="badges">
                    <span class="badge ${catClass}">${attr.categoria}</span>
                    <span class="badge ${estadoClass}" id="badge-estado-${attr.id}">${attr.estado}</span>
                </div>

                <div class="card-toggle">
                    <label class="toggle-label" for="toggle-${attr.id}">
                        <span class="toggle-text">Operativa</span>
                        <div class="toggle-switch">
                            <input
                                type="checkbox"
                                id="toggle-${attr.id}"
                                ${attr.estado === 'activa' ? 'checked' : ''}
                                onchange="patchEstado('${attr.id}', this.checked)"
                            >
                            <span class="toggle-slider"></span>
                        </div>
                    </label>
                </div>
                
                <div class="card-details">
                    <div class="detail-item">
                        <span class="detail-label">Altura Min.</span>
                        <span class="detail-value">
                            <i class="fa-solid fa-ruler-vertical"></i> ${attr.altura_minima} cm
                        </span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Espera</span>
                        <span class="detail-value">
                            <i class="fa-solid fa-clock"></i> ${attr.tiempo_espera} min
                        </span>
                    </div>
                </div>
            </div>
        `;
        grid.appendChild(card);
    });
}

// Handler general del formulario (Create & Update)
async function handleFormSubmit(event) {
    event.preventDefault();

    // Obtener valores del form
    const id = document.getElementById('attractionId').value;
    const nombre = document.getElementById('nombre').value;
    const categoria = document.getElementById('categoria').value;
    const estado = document.getElementById('estado').value;
    const altura_minima = parseInt(document.getElementById('altura_minima').value);
    const tiempo_espera = parseInt(document.getElementById('tiempo_espera').value);

    const attractionData = {
        nombre,
        categoria,
        estado,
        altura_minima,
        tiempo_espera
    };

    try {
        if (id) {
            // PATCH: Actualizar
            await updateAttraction(id, attractionData);
            Swal.fire({
                icon: 'success',
                title: '¡Actualizado!',
                text: 'La atracción ha sido actualizada con éxito.',
                timer: 2000,
                showConfirmButton: false
            });
        } else {
            // POST: Crear nuevo
            // Si el backend es json-server genera IDs numéricos en formato String, nosotros podemos omitirlo o generarlo
            // JSON Server le añade auto el id si no lo mandamos
            await createAttraction(attractionData);
            Swal.fire({
                icon: 'success',
                title: '¡Registrado!',
                text: 'La atracción ha sido registrada con éxito.',
                timer: 2000,
                showConfirmButton: false
            });
        }
        closeModal();
        fetchAttractions(); // Refrescar lista
    } catch (error) {
        console.error('Error:', error);
        mostrarMensaje('Ocurrió un error al guardar.', 'error');
    }
}

// POST: Registrar una nueva atracción con ID secuencial
async function createAttraction(data) {
    // Obtener todas las atracciones para calcular el siguiente ID
    const res = await fetch(API_URL);
    const todas = await res.json();

    // Encontrar el ID máximo actual y sumarle 1
    const maxId = todas.length > 0
        ? Math.max(...todas.map(a => parseInt(a.id) || 0))
        : 0;
    const nuevoId = String(maxId + 1);

    const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: nuevoId, ...data })
    });
    if (!response.ok) throw new Error('Error al crear la atracción');
}

// PATCH: Actualizar info de una atracción (cargar datos al modal)
async function editAttraction(id) {
    try {
        // GET 1 especifico
        const response = await fetch(`${API_URL}/${id}`);
        if (!response.ok) throw new Error('No se pudo obtener la atracción');

        const data = await response.json();

        // Purgar formulario con los datos recibidos
        document.getElementById('attractionId').value = data.id;
        document.getElementById('nombre').value = data.nombre;
        document.getElementById('categoria').value = data.categoria;
        document.getElementById('estado').value = data.estado;
        document.getElementById('altura_minima').value = data.altura_minima;
        document.getElementById('tiempo_espera').value = data.tiempo_espera;

        // Cambiar título modal y mostrar
        document.getElementById('modalTitle').innerText = 'Editar Atracción';
        const modal = document.getElementById('attractionModal');
        modal.classList.remove('hidden');
    } catch (error) {
        console.error('Error:', error);
    }
}

// PATCH: Actualizar SOLO el estado via endpoint dedicado
async function patchEstado(id, operativa) {
    const nuevoEstado = operativa ? 'activa' : 'en mantenimiento';

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ estado: nuevoEstado })
        });

        if (!response.ok) throw new Error('Error al actualizar el estado');

        // Actualizar el badge visualmente sin recargar toda la lista
        const badge = document.getElementById(`badge-estado-${id}`);
        if (badge) {
            badge.className = `badge ${getEstadoClass(nuevoEstado)}`;
            badge.textContent = nuevoEstado;
        }

        Swal.fire({
            icon: 'success',
            title: operativa ? '¡Activa!' : '¡En mantenimiento!',
            text: `El estado fue actualizado a "${nuevoEstado}".`,
            timer: 1800,
            showConfirmButton: false,
            toast: true,
            position: 'top-end'
        });
    } catch (error) {
        console.error('Error:', error);
        mostrarMensaje('No se pudo actualizar el estado.', 'error');
        // Revertir el checkbox si falló
        const toggle = document.getElementById(`toggle-${id}`);
        if (toggle) toggle.checked = !operativa;
    }
}

// PATCH: Executar el Update a la API
async function updateAttraction(id, data) {
    const response = await fetch(`${API_URL}/${id}`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
    });
    if (!response.ok) throw new Error('Error al actualizar la atracción');
}

// DELETE: Eliminar una atracción con confirmación
async function deleteAttraction(id) {
    const result = await Swal.fire({
        title: '¿Estás seguro?',
        text: '¡Esta acción no se puede deshacer!',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#3085d6',
        cancelButtonColor: '#d33',
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
    });

    if (result.isConfirmed) {
        try {
            const response = await fetch(`${API_URL}/${id}`, {
                method: 'DELETE'
            });
            if (!response.ok) throw new Error('Error al eliminar');

            Swal.fire({
                icon: 'success',
                title: '¡Eliminada!',
                text: 'La atracción ha sido eliminada con éxito.',
                timer: 2000,
                showConfirmButton: false
            });
            fetchAttractions(); // Refrescar lista
        } catch (error) {
            console.error('Error:', error);
            mostrarMensaje('No se pudo eliminar la atracción.', 'error');
        }
    }
}

// Utils (UI)
function getEstadoClass(estado) {
    switch (estado.toLowerCase()) {
        case 'activa': return 'status-activa';
        case 'en mantenimiento': return 'status-mantenimiento';
        case 'fuera de servicio': return 'status-fuera';
        default: return 'status-mantenimiento';
    }
}

function getCategoriaClass(categoria) {
    switch (categoria.toLowerCase()) {
        case 'infantil': return 'cat-infantil';
        case 'familiar': return 'cat-familiar';
        case 'extrema': return 'cat-extrema';
        case 'acuática': return 'cat-acuática';
        case 'temática': return 'cat-temática';
        default: return 'cat-familiar';
    }
}

function openModal() {
    document.getElementById('attractionForm').reset();
    document.getElementById('attractionId').value = ''; // Ensure blank ID for Create
    document.getElementById('modalTitle').innerText = 'Registrar Atracción';
    const modal = document.getElementById('attractionModal');
    modal.classList.remove('hidden');
}

function closeModal() {
    const modal = document.getElementById('attractionModal');
    modal.classList.add('hidden');
}

function showLoading(show) {
    const loader = document.getElementById('loading');
    if (show) {
        loader.classList.add('active');
    } else {
        loader.classList.remove('active');
    }
}

function mostrarMensaje(msg, type) {
    Swal.fire({
        icon: type === 'error' ? 'error' : (type === 'success' ? 'success' : 'info'),
        title: type === 'error' ? '¡Error!' : 'Aviso',
        text: msg,
        confirmButtonText: 'Aceptar'
    });
}
