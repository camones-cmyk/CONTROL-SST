const SUPABASE_URL = 'https://xyfpczgklaaszuvaqvoa.supabase.co'; 1

const SUPABASE_KEY = 'sb_publishable_cZB78KSsrmef0DfHREkTlA_kiaTPB9h';
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

let sesion = null;
let currentTab = 'panel';

document.addEventListener('DOMContentLoaded', () => {
  const fecha = new Date().toLocaleDateString('es-PE', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  document.getElementById('current-date').textContent = `Actualizado: ${fecha}`;
  
  document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const user = document.getElementById('usuario').value.trim();
    
    if (user.toLowerCase() === 'admin') {
      sesion = { rol: 'admin', ruc: null };
      iniciarApp('empresas');
    } else {
      sesion = { rol: 'contratista', ruc: user };
      iniciarApp('trabajadores');
    }
  });

  document.getElementById('btn-reset').addEventListener('click', () => location.reload());
});

function iniciarApp(tabInicial) {
  document.getElementById('login-view').style.display = 'none';
  document.getElementById('app-view').style.display = 'block';
  renderSidebar();
  renderTab(tabInicial);
}

function renderSidebar() {
  const nav = document.getElementById('sidebar');
  const tabs = [
    ['panel', '📊', 'Panel general'], ['empresas', '🏭', 'Empresas'],
    ['trabajadores', '👷', 'Trabajadores'], ['documentos', '📋', 'Documentos SST'],
    ['evaluacion', '📝', 'Evaluación Mensual'], 
    ['resultados', '📈', 'Panel de Resultados'],
    ['autorizaciones', '🛡️', 'Autorizaciones'], ['requisitos', '⚙️', 'Requisitos'],
    ['configuracion', '⚙️', 'Configuración']
  ];

  nav.innerHTML = tabs
    .filter(([id]) => {
      if (sesion.rol === 'admin') return true;
      return !['empresas', 'requisitos', 'configuracion', 'evaluacion', 'resultados'].includes(id); 
    })
    .map(([id, icon, label]) => `<button class="nav ${currentTab === id ? 'active' : ''}" onclick="switchTab('${id}')"><span>${icon}</span> ${label}</button>`)
    .join('') + `<div class="side-note">Agro Industrial Paramonga S.A.</div>`;
}

window.switchTab = (tab) => {
  currentTab = tab;
  renderSidebar();
  renderTab(tab);
};

const ACTIVIDADES = [
  'Todas las actividades', 'Mantenimiento mecánico', 'Trabajo eléctrico', 
  'Trabajo en altura', 'Trabajo en caliente', 'Espacios confinados', 
  'Pintura industrial', 'Izaje de cargas'
];

async function renderTab(tab) {
  const titles = { panel: 'Panel general', empresas: 'Empresas contratistas', trabajadores: 'Trabajadores', documentos: 'Documentos SST', evaluacion: 'Evaluación Mensual', resultados: 'Panel de Resultados', autorizaciones: 'Autorizaciones', requisitos: 'Requisitos SST', configuracion: 'Configuración' };
  document.getElementById('page-title').textContent = titles[tab] || 'Panel';
  const container = document.getElementById('tab-content');
  container.innerHTML = '<p>Cargando datos...</p>';

  if (tab === 'empresas') {
    const { data: empresas, error } = await db.from('empresas').select('*');
    if (error) return container.innerHTML = `<p>Error: ${error.message}</p>`;

    const opcionesActividades = ACTIVIDADES.map(act => `<option value="${act}">${act}</option>`).join('');

    container.innerHTML = `
      <div class="card">
        <h2>Registrar empresa contratista</h2>
        <form class="form" id="form-empresa">
          <label>Razón social<input type="text" id="empresa-nombre" required></label>
          <label>RUC (11 dígitos)<input type="text" id="empresa-ruc" required></label>
          <label>Contacto<input type="text" id="empresa-contacto" required></label>
          <label>Actividad principal
            <select id="empresa-actividad" required>
              <option value="">Seleccione actividad...</option>
              ${opcionesActividades}
            </select>
          </label>
          <button type="submit">Guardar Empresa</button>
        </form>
      </div>
      <div class="card">
        <h2>Empresas registradas</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Razón social</th><th>RUC</th><th>Contacto</th><th>Actividad</th></tr></thead>
            <tbody>
              ${empresas.length === 0 ? '<tr><td colspan="4">No hay empresas registradas.</td></tr>' : 
                empresas.map(e => `<tr><td>${e.nombre}</td><td>${e.ruc}</td><td>${e.contacto}</td><td><span class="pill success">${e.actividad || 'No asignada'}</span></td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('form-empresa').addEventListener('submit', async (e) => {
      e.preventDefault();
      const { error } = await db.from('empresas').insert([{
        nombre: document.getElementById('empresa-nombre').value,
        ruc: document.getElementById('empresa-ruc').value,
        contacto: document.getElementById('empresa-contacto').value,
        actividad: document.getElementById('empresa-actividad').value
      }]);
      if (error) alert('Error: ' + error.message);
      else { alert('Empresa guardada'); renderTab('empresas'); }
    });
  } 
  
  else if (tab === 'trabajadores') {
    let empresas = sesion.rol === 'admin' ? (await db.from('empresas').select('*')).data : (await db.from('empresas').select('*').eq('ruc', sesion.ruc)).data;
    if(!empresas || empresas.length === 0) return container.innerHTML = `<p>No se encontró tu empresa.</p>`;

    const opcionesEmpresas = empresas.map(e => `<option value="${e.id}">${e.nombre}</option>`).join('');
    const empActiva = empresas[0];

    container.innerHTML = `
      <div class="card">
        <h2>Gestión de Trabajadores</h2>
        ${sesion.rol === 'admin' ? `<label>Seleccionar Empresa: <select id="select-empresa" style="margin-bottom:15px; padding:8px;">${opcionesEmpresas}</select></label>` : `<p>Empresa: <strong>${empActiva.nombre}</strong></p>`}
        <div style="margin-top:20px; padding:15px; background:#f9f9f9; border-radius:8px; border: 1px solid #ddd;">
          <h3>Registrar nuevo trabajador</h3>
          <form class="form" id="form-trabajador" style="margin-top:10px;">
            <label>Nombre completo<input type="text" id="trab-nombre" required></label>
            <label>DNI<input type="text" id="trab-dni" required></label>
            <label>Puesto<input type="text" id="trab-puesto" required></label>
            <button type="submit">Guardar Trabajador</button>
          </form>
        </div>
      </div>
      <div class="card" style="margin-top:20px;">
        <h2>Lista de Trabajadores</h2>
        <div id="lista-trabajadores"><p>Cargando...</p></div>
      </div>
    `;

    async function cargarTrabajadores(empresaId) {
      const { data: trabajadores } = await db.from('trabajadores').select('*').eq('empresa_id', empresaId);
      const div = document.getElementById('lista-trabajadores');
      div.innerHTML = trabajadores.length === 0 ? `<p>No hay trabajadores registrados aún.</p>` : `
        <div class="table-wrap"><table><thead><tr><th>Nombre</th><th>DNI</th><th>Puesto</th></tr></thead><tbody>
          ${trabajadores.map(t => `<tr><td>${t.nombre}</td><td>${t.dni}</td><td>${t.puesto}</td></tr>`).join('')}
        </tbody></table></div>`;
    }

    cargarTrabajadores(empActiva.id);

    document.getElementById('form-trabajador').addEventListener('submit', async (e) => {
      e.preventDefault();
      let empresaId = sesion.rol === 'admin' ? document.getElementById('select-empresa').value : empActiva.id;
      const { error } = await db.from('trabajadores').insert([{
        empresa_id: empresaId,
        nombre: document.getElementById('trab-nombre').value,
        dni: document.getElementById('trab-dni').value,
        puesto: document.getElementById('trab-puesto').value
      }]);
      if (error) alert('Error al guardar: ' + error.message);
      else {
        alert('¡Trabajador registrado!');
        document.getElementById('form-trabajador').reset();
        cargarTrabajadores(empresaId); 
      }
    });

    if (sesion.rol === 'admin') {
      document.getElementById('select-empresa').addEventListener('change', (e) => cargarTrabajadores(e.target.value));
    }
  }

  else if (tab === 'documentos') {
    let empresas = sesion.rol === 'admin' ? (await db.from('empresas').select('*')).data : (await db.from('empresas').select('*').eq('ruc', sesion.ruc)).data;
    if(!empresas || empresas.length === 0) return container.innerHTML = `<p>No se encontró tu empresa.</p>`;
    const empActiva = empresas[0];
    const opcionesEmpresas = empresas.map(e => `<option value="${e.id}">${e.nombre}</option>`).join('');

    container.innerHTML = `
      <div class="card">
        <h2>Gestión de Documentos</h2>
        ${sesion.rol === 'admin' ? `<select id="select-empresa-doc" style="margin-bottom:15px; padding:8px;">${opcionesEmpresas}</select>` : `<p>Empresa: <strong>${empActiva.nombre}</strong></p>`}
        <div id="lista-documentos-trabajadores"><p>Cargando...</p></div>
      </div>
    `;

    async function cargarDocumentos(empresaId) {
      const { data: trabajadores } = await db.from('trabajadores').select('*').eq('empresa_id', empresaId);
      const div = document.getElementById('lista-documentos-trabajadores');
      if (!trabajadores || trabajadores.length === 0) return div.innerHTML = `<p>No hay trabajadores registrados en esta empresa.</p>`;

      const { data: empresa } = await db.from('empresas').select('actividad').eq('id', empresaId).single();
      let reqs = [];
      if (empresa.actividad === 'Todas las actividades' || !empresa.actividad) {
        const { data } = await db.from('matriz_requisitos').select('requisito');
        reqs = [...new Set(data.map(r => r.requisito))];
      } else {
        const { data } = await db.from('matriz_requisitos').select('requisito').eq('actividad', empresa.actividad);
        reqs = data.map(r => r.requisito);
      }

      let html = '';
      for (const t of trabajadores) {
        const { data: docsSubidos } = await db.from('documentos').select('*').eq('trabajador_id', t.id);
        html += `
          <div style="border: 1px solid #ddd; padding: 15px; margin-bottom: 15px; border-radius: 8px;">
            <h3 style="margin-bottom:10px; color:var(--primary-green);">Trabajador: ${t.nombre} (DNI: ${t.dni})</h3>
            <table><thead><tr><th>Requisito</th><th>Estado</th><th>Acción</th></tr></thead><tbody>
                ${reqs.map(req => {
                  const doc = docsSubidos.find(d => d.requisito === req);
                  const estado = doc ? doc.estado : 'Pendiente';
                  const color = estado === 'Aprobado' ? 'success' : (estado === 'Pendiente' ? 'warning' : 'danger');
                  const cleanReq = req.replace(/[^a-zA-Z0-9]/g, '');
                  return `
                    <tr>
                      <td>${req}</td>
                      <td><span class="pill ${color}">${estado}</span></td>
                      <td>
                        ${doc && doc.archivo_url ? `<a href="${doc.archivo_url}" target="_blank" style="font-size:12px; color:blue;">Ver Archivo</a>` : ''}
                        <input type="file" id="file-${t.id}-${cleanReq}" style="display:none;" onchange="subirArchivo(event, ${t.id}, '${req}')">
                        <button onclick="document.getElementById('file-${t.id}-${cleanReq}').click()" style="padding:5px 10px; background:#eee; border:none; border-radius:5px; cursor:pointer; font-size:12px; margin-left:5px;">Subir</button>
                      </td>
                    </tr>`;
                }).join('')}
              </tbody></table>
          </div>`;
      }
      div.innerHTML = html;
    }

    cargarDocumentos(empActiva.id);
    if(sesion.rol === 'admin') {
      document.getElementById('select-empresa-doc').addEventListener('change', (e) => cargarDocumentos(e.target.value));
    }

    window.subirArchivo = async (event, trabajadorId, requisito) => {
      const file = event.target.files[0];
      if (!file) return;
      const fileExt = file.name.split('.').pop();
      const cleanReq = requisito.replace(/[^a-zA-Z0-9]/g, '');
      const fileName = `${trabajadorId}-${cleanReq}-${Date.now()}.${fileExt}`;

      const { error } = await db.storage.from('documentos').upload(fileName, file);
      if (error) return alert('Error al subir archivo: ' + error.message);

      const { data: publicUrlData } = db.storage.from('documentos').getPublicUrl(fileName);
      const url = publicUrlData.publicUrl;

      const { data: existeDoc } = await db.from('documentos').select('id').eq('trabajador_id', trabajadorId).eq('requisito', requisito).single();

      if (existeDoc) {
        await db.from('documentos').update({ archivo_url: url, estado: 'Aprobado' }).eq('id', existeDoc.id);
      } else {
        await db.from('documentos').insert([{ trabajador_id: trabajadorId, requisito: requisito, archivo_url: url, estado: 'Aprobado' }]);
      }
      alert('Archivo subido con éxito');
      renderTab('documentos');
    };
  }

  else if (tab === 'evaluacion') {
    const { data: empresas } = await db.from('empresas').select('*');
    const { data: trabajadores } = await db.from('trabajadores').select('*');
    
    const opcionesEmpresas = empresas.map(e => `<option value="${e.id}">${e.nombre}</option>`).join('');

    container.innerHTML = `
      <div class="card">
        <h2>Nueva Evaluación de SST</h2>
        <form class="form" id="form-evaluacion" style="grid-template-columns: 1fr 1fr;">
          <label>Empresa contratista
            <select id="eval-empresa" required><option value="">Seleccione...</option>${opcionesEmpresas}</select>
          </label>
          <label>Trabajador
            <select id="eval-trabajador" required><option value="">Seleccione empresa primero...</option></select>
          </label>
          <label>Fecha de evaluación<input type="date" id="eval-fecha" value="${new Date().toISOString().split('T')[0]}" required></label>
          <label>Prevencionista responsable<input type="text" id="eval-prevencionista" placeholder="Nombre completo" required></label>
        </form>
      </div>
      
      <div class="card" id="tabla-requisitos" style="display:none;">
        <h2>Verificación de Requisitos (Índice II)</h2>
        <p style="margin-bottom:15px; font-size:14px; color:#666;">Marque el porcentaje de cumplimiento del documento. Si no aplica, marque la casilla NA. <strong>Fórmula: Requisitos Incumplidos / Total Evaluado × 100.</strong></p>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Requisito</th><th>¿No Aplica? (NA)</th><th>Nivel de Cumplimiento</th><th>Observación</th></tr></thead>
            <tbody id="cuerpo-requisitos"></tbody>
          </table>
        </div>
        <button id="btn-guardar-evaluacion" style="margin-top:20px; padding:10px 20px; background:var(--primary-green); color:white; border:none; border-radius:8px; cursor:pointer; font-weight:bold;">Calcular II y Guardar</button>
      </div>

      <div class="card" id="resultado-evaluacion" style="display:none;">
        <div id="texto-resultado-pdf" style="padding:20px; background:#fff; border:1px solid #ddd; border-radius:8px;">
          <!-- Aquí se inyecta el resultado -->
        </div>
        <button id="btn-generar-pdf" style="margin-top:20px; padding:10px 20px; background:var(--primary-red); color:white; border:none; border-radius:8px; cursor:pointer; font-weight:bold;">Descargar Informe PDF</button>
      </div>
    `;

    const selectEmpresa = document.getElementById('eval-empresa');
    const selectTrabajador = document.getElementById('eval-trabajador');
    
    selectEmpresa.addEventListener('change', async () => {
      const empId = selectEmpresa.value;
      const filtrados = trabajadores.filter(t => t.empresa_id == empId);
      selectTrabajador.innerHTML = filtrados.length ? filtrados.map(t => `<option value="${t.id}">${t.nombre} - DNI: ${t.dni}</option>`).join('') : '<option value="">No hay trabajadores</option>';
      
      const emp = empresas.find(e => e.id == empId);
      let reqs = [];
      if (emp.actividad === 'Todas las actividades' || !emp.actividad) {
        const { data } = await db.from('matriz_requisitos').select('requisito');
        reqs = [...new Set(data.map(r => r.requisito))];
      } else {
        const { data } = await db.from('matriz_requisitos').select('requisito').eq('actividad', emp.actividad);
        reqs = data.map(r => r.requisito);
      }
      
      document.getElementById('cuerpo-requisitos').innerHTML = reqs.map((req, index) => `
        <tr>
          <td>${req}</td>
          <td style="text-align:center;"><input type="checkbox" class="na-req" id="na-${index}" onchange="document.getElementById('porc-${index}').disabled = this.checked"></td>
          <td>
            <select class="porc-req" id="porc-${index}" data-req="${req}">
              <option value="100">Cumplido (100%)</option>
              <option value="50">Parcial (50%)</option>
              <option value="0">Incumplido (0%)</option>
            </select>
          </td>
          <td><input type="text" class="obs-req" data-req="${req}" placeholder="Opcional"></td>
        </tr>
      `).join('');
      
      document.getElementById('tabla-requisitos').style.display = 'block';
      document.getElementById('resultado-evaluacion').style.display = 'none';
    });

    document.getElementById('btn-guardar-evaluacion').addEventListener('click', async () => {
      const empId = selectEmpresa.value;
      const trabId = selectTrabajador.value;
      const fecha = document.getElementById('eval-fecha').value;
      const prevencionista = document.getElementById('eval-prevencionista').value;
      
      if (!empId) return alert('Por favor, selecciona una empresa.');
      if (!trabId) return alert('Por favor, selecciona un trabajador.');
      if (!prevencionista.trim()) return alert('Por favor, escribe el nombre del prevencionista.');

      const nombreEmpresa = empresas.find(e => e.id == empId)?.nombre;
      const nombreTrabajador = trabajadores.find(t => t.id == trabId)?.nombre;
      const dniTrabajador = trabajadores.find(t => t.id == trabId)?.dni;
      const actividadEmpresa = empresas.find(e => e.id == empId)?.actividad || 'No asignada';

      const selects = document.querySelectorAll('.porc-req');
      const obs = document.querySelectorAll('.obs-req');
      const nas = document.querySelectorAll('.na-req');
      
      let totalEvaluados = 0; 
      let incumplidos = 0;    
      let detalles = [];

      selects.forEach((select, index) => {
        const esNA = nas[index].checked;
        const porcentaje = parseInt(select.value);
        const req = select.getAttribute('data-req');
        const observacion = obs[index].value;
        
        if (!esNA) {
          totalEvaluados++;
          if (porcentaje < 100) {
            incumplidos++;
          }
        }
        
        detalles.push({ 
          requisito: req, 
          estado: esNA ? 'No Aplica' : (porcentaje === 100 ? 'Aprobado' : 'Incumplido'),
          porcentaje: porcentaje,
          observacion 
        });
      });

      if (totalEvaluados === 0) return alert('Debes evaluar al menos un requisito (no todos pueden ser "No Aplica").');

      const ii = (incumplidos / totalEvaluados) * 100;
      const cumplimiento = 100 - ii; 

      const { data: evalGuardada, error } = await db.from('evaluaciones').insert([{
        empresa_id: empId, trabajador_id: trabId, actividad: actividadEmpresa,
        fecha_evaluacion: fecha, prevencionista, 
        porcentaje_cumplimiento: cumplimiento, porcentaje_incumplimiento: ii
      }]).select().single();

      if (error) return alert('Error al guardar en base de datos: ' + error.message);

      await db.from('evaluacion_detalle').insert(detalles.map(d => ({ evaluacion_id: evalGuardada.id, ...d })));

      document.getElementById('resultado-evaluacion').style.display = 'block';
      document.getElementById('texto-resultado-pdf').innerHTML = `
        <div style="text-align:center; margin-bottom:20px;">
          <h2 style="color:var(--primary-red); margin:0;">CONTROL SST - INFORME DE EVALUACIÓN</h2>
          <p style="margin:5px 0;">Agro Industrial Paramonga S.A.</p>
        </div>
        <p><strong>Empresa contratista:</strong> ${nombreEmpresa}</p>
        <p><strong>Trabajador:</strong> ${nombreTrabajador} (DNI: ${dniTrabajador})</p>
        <p><strong>Actividad:</strong> ${actividadEmpresa}</p>
        <p><strong>Fecha:</strong> ${fecha}</p>
        <p><strong>Prevencionista:</strong> ${prevencionista}</p>
        <hr style="margin:15px 0;">
        <p><strong>Total Evaluado:</strong> ${totalEvaluados} (de los requisitos aplicables)</p>
        <p><strong>Requisitos Incumplidos:</strong> ${incumplidos}</p>
        <h3 style="color:var(--primary-red);">Índice de Incumplimiento (II): ${ii.toFixed(1)}%</h3>
        <h3 style="color:var(--primary-green);">Nivel de Cumplimiento: ${cumplimiento.toFixed(1)}%</h3>
        <p style="margin-top:10px;"><em>Meta del proyecto: Reducir el II a un 20%.</em></p>
        <div style="margin-top:40px; display:flex; justify-content:space-between;">
          <div style="text-align:center; border-top:1px solid #000; width:40%; padding-top:5px;">Firma Prevencionista</div>
          <div style="text-align:center; border-top:1px solid #000; width:40%; padding-top:5px;">Firma Jefe SST</div>
        </div>
      `;

      document.getElementById('btn-generar-pdf').addEventListener('click', () => {
        const element = document.getElementById('texto-resultado-pdf');
        const opt = {
          margin:       10,
          filename:     `Evaluacion_SST_${nombreEmpresa.replace(/\s/g, '_')}.pdf`,
          image:        { type: 'jpeg', quality: 0.98 },
          html2canvas:  { scale: 2 },
          jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };
        html2pdf().set(opt).from(element).save();
      });
    });
  }

  else if (tab === 'resultados') {
    const { data: evaluaciones } = await db.from('evaluaciones').select('*');
    const { data: detalles } = await db.from('evaluacion_detalle').select('*');
    const { data: empresas } = await db.from('empresas').select('*');
    
    if (!evaluaciones || evaluaciones.length === 0) {
      return container.innerHTML = `<div class="card"><p>Aún no hay evaluaciones registradas para mostrar resultados.</p></div>`;
    }

    const mesesData = {};
    evaluaciones.forEach(ev => {
      const fecha = new Date(ev.fecha_evaluacion);
      const mesAnio = fecha.toLocaleString('es-PE', { month: 'long', year: 'numeric' });
      if (!mesesData[mesAnio]) mesesData[mesAnio] = { totalRequisitos: 0, incumplidos: 0 };
      
      const evDetalles = detalles.filter(d => d.evaluacion_id === ev.id);
      const aplicables = evDetalles.filter(d => d.estado !== 'No Aplica');
      const incumplidos = aplicables.filter(d => d.porcentaje < 100);
      
      mesesData[mesAnio].totalRequisitos += aplicables.length;
      mesesData[mesAnio].incumplidos += incumplidos.length;
    });

    let sumTotal = 0;
    let sumIncumplidos = 0;
    let tablaMensual = '';

    for (const [mes, data] of Object.entries(mesesData)) {
      const iiMes = data.totalRequisitos > 0 ? (data.incumplidos / data.totalRequisitos) * 100 : 0;
      const colorMes = iiMes <= 20 ? 'success' : (iiMes <= 50 ? 'warning' : 'danger');
      
      sumTotal += data.totalRequisitos;
      sumIncumplidos += data.incumplidos;

      tablaMensual += `
        <tr>
          <td style="text-transform: capitalize; font-weight: bold; background: #f9f9f9;">${mes}</td>
          <td style="text-align: center;">${data.totalRequisitos}</td>
          <td style="text-align: center;">${data.incumplidos}</td>
          <td style="text-align: center;"><span class="pill ${colorMes}">${iiMes.toFixed(1)}%</span></td>
        </tr>
      `;
    }
    const iiGlobal = sumTotal > 0 ? (sumIncumplidos / sumTotal) * 100 : 0;

    const contratasData = {};
    evaluaciones.forEach(ev => {
      const nombreEmp = empresas.find(e => e.id === ev.empresa_id)?.nombre || 'Desconocida';
      if (!contratasData[nombreEmp]) contratasData[nombreEmp] = { totalRequisitos: 0, incumplidos: 0 };
      
      const evDetalles = detalles.filter(d => d.evaluacion_id === ev.id);
      const aplicables = evDetalles.filter(d => d.estado !== 'No Aplica');
      const incumplidos = aplicables.filter(d => d.porcentaje < 100);
      
      contratasData[nombreEmp].totalRequisitos += aplicables.length;
      contratasData[nombreEmp].incumplidos += incumplidos.length;
    });

    let tablaContratas = '';
    for (const [nombre, data] of Object.entries(contratasData)) {
      const iiContrata = data.totalRequisitos > 0 ? (data.incumplidos / data.totalRequisitos) * 100 : 0;
      const colorContrata = iiContrata <= 20 ? 'success' : (iiContrata <= 50 ? 'warning' : 'danger');
      
      tablaContratas += `
        <tr>
          <td style="font-weight: bold;">${nombre}</td>
          <td style="text-align: center;">${data.totalRequisitos}</td>
          <td style="text-align: center;">${data.incumplidos}</td>
          <td style="text-align: center;"><span class="pill ${colorContrata}">${iiContrata.toFixed(1)}%</span></td>
        </tr>
      `;
    }

    container.innerHTML = `
      <div class="card">
        <h2 style="text-align: center; color: #2a7b9b; border-bottom: 2px solid #2a7b9b; padding-bottom: 10px; margin-bottom: 20px;">CUADRO DE INDICADOR DE INCUMPLIMIENTO MENSUAL</h2>
        <div class="table-wrap">
          <table style="border: 1px solid #ccc;">
            <thead style="background-color: #6aa9c4; color: white;">
              <tr>
                <th style="padding: 15px; border: 1px solid #fff;">Mes</th>
                <th style="padding: 15px; border: 1px solid #fff;">Total de requisitos evaluados</th>
                <th style="padding: 15px; border: 1px solid #fff;">Número de requisitos incumplidos</th>
                <th style="padding: 15px; border: 1px solid #fff;">Indicador de incumplimiento</th>
              </tr>
            </thead>
            <tbody>
              ${tablaMensual}
            </tbody>
            <tfoot style="background-color: #e0f0f5; font-weight: bold;">
              <tr>
                <td colspan="3" style="text-align: center; padding: 15px; border: 1px solid #fff;">Promedio total</td>
                <td style="text-align: center; padding: 15px; border: 1px solid #fff; font-size: 18px; color: #d32f2f;">${iiGlobal.toFixed(1)}%</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div class="card">
        <h2 style="text-align: center; color: #2a7b9b; border-bottom: 2px solid #2a7b9b; padding-bottom: 10px; margin-bottom: 20px;">RENDIMIENTO POR CONTRATA</h2>
        <div class="table-wrap">
          <table style="border: 1px solid #ccc;">
            <thead style="background-color: #f4b41a; color: white;">
              <tr>
                <th style="padding: 15px; border: 1px solid #fff;">Empresa Contratista</th>
                <th style="padding: 15px; border: 1px solid #fff;">Total evaluados</th>
                <th style="padding: 15px; border: 1px solid #fff;">Incumplidos</th>
                <th style="padding: 15px; border: 1px solid #fff;">II Individual</th>
              </tr>
            </thead>
            <tbody>
              ${tablaContratas}
            </tbody>
          </table>
        </div>
        <p style="margin-top: 15px; font-size: 12px; color: #666; text-align: center;">
          * Este cuadro te permite ver qué contratista tiene un mayor índice de incumplimiento.
        </p>
      </div>
    `;
  }

  else if (tab === 'requisitos') {
    const { data: reqs } = await db.from('matriz_requisitos').select('*');
    let thead = `<tr><th>Requisitos de SST</th>${ACTIVIDADES.filter(a => a !== 'Todas las actividades').map(a => `<th>${a}</th>`).join('')}</tr>`;
    let tbody = [...new Set(reqs.map(r => r.requisito))].map(reqName => {
      let row = `<tr><td>${reqName}</td>`;
      ACTIVIDADES.filter(a => a !== 'Todas las actividades').forEach(act => {
        const aplica = reqs.some(r => r.requisito === reqName && r.actividad === act);
        row += `<td style="text-align:center;">${aplica ? '<span class="pill success">X</span>' : '-'}</td>`;
      });
      return row + `</tr>`;
    }).join('');

    container.innerHTML = `<div class="card"><h2>Matriz de Requisitos</h2><div class="table-wrap"><table><thead>${thead}</thead><tbody>${tbody}</tbody></table></div></div>`;
  }
  
  else if (tab === 'panel') {
     container.innerHTML = `<div class="card"><h2>Bienvenido al Panel de Control</h2><p>Selecciona una opción del menú izquierdo para gestionar la información.</p></div>`;
  } else {
    container.innerHTML = `<div class="card"><h2>Sección en construcción</h2><p>Esta vista estará disponible próximamente.</p></div>`;
  }
}
