import CallKit
import ExpoModulesCore

private let EVENTO = "onEstadoLlamada"
private let CLAVE_ENTRANTE = "teselia.llamadas.entrante"

// ios no deja llamar sin confirmar: la app abre `tel:` y aquí solo se observa la llamada
// (CXCallObserver) para saber cuándo se marca, conecta y cuelga. El observador vive mientras la
// app esté viva (primer plano o el poco tiempo en segundo plano): también ve las llamadas que te
// hacen. Cuando termina una ENTRANTE que se llegó a coger, se guarda (inicio, conexión, fin) para
// que la app ofrezca apuntarla en un cliente. iOS no da el número de teléfono a ninguna app.
public class TeseliaLlamadasModule: Module {
  private var observador: CXCallObserver?
  private var delegado: DelegadoLlamadas?
  // por llamada: cuándo empezó y cuándo conectó
  private var inicios: [UUID: Double] = [:]
  private var conexiones: [UUID: Double] = [:]

  public func definition() -> ModuleDefinition {
    Name("TeseliaLlamadas")

    Events(EVENTO)

    OnCreate {
      DispatchQueue.main.async { self.arrancar() }
    }

    Function("puedeLlamarDirecto") { () -> Bool in
      false
    }

    // true mientras haya una llamada sin colgar (se mira al volver a la app por si se perdió el aviso)
    Function("hayLlamadaEnCurso") { () -> Bool in
      let observador = self.observador ?? CXCallObserver()
      return observador.calls.contains { !$0.hasEnded }
    }

    AsyncFunction("llamarDirecto") { (_: String) -> Bool in
      // en iphone siempre se llama con `tel:` desde js
      false
    }

    AsyncFunction("empezarEscucha") { () -> Bool in
      self.arrancar()
      return true
    }.runOnQueue(.main)

    // el observador sigue vivo para ver las llamadas entrantes; esto ya no lo para
    AsyncFunction("pararEscucha") {}.runOnQueue(.main)

    // última llamada ENTRANTE cogida y ya colgada (json) o null
    Function("leerEntrante") { () -> String? in
      UserDefaults.standard.string(forKey: CLAVE_ENTRANTE)
    }

    Function("borrarEntrante") {
      UserDefaults.standard.removeObject(forKey: CLAVE_ENTRANTE)
    }

    OnDestroy {
      self.observador?.setDelegate(nil, queue: nil)
      self.observador = nil
      self.delegado = nil
    }
  }

  private func arrancar() {
    if observador != nil { return }
    let delegado = DelegadoLlamadas { [weak self] llamada in
      self?.avisa(llamada)
    }
    let observador = CXCallObserver()
    observador.setDelegate(delegado, queue: DispatchQueue.main)
    self.delegado = delegado
    self.observador = observador
  }

  private func avisa(_ llamada: CXCall) {
    let ahora = Date().timeIntervalSince1970 * 1000
    let id = llamada.uuid
    if inicios[id] == nil { inicios[id] = ahora }
    if llamada.hasConnected && conexiones[id] == nil { conexiones[id] = ahora }

    let estado: String
    if llamada.hasEnded {
      estado = "colgada"
    } else if llamada.hasConnected {
      estado = "conectada"
    } else if llamada.isOutgoing {
      estado = "marcando"
    } else {
      estado = "entrante"
    }

    var datos: [String: Any] = [
      "estado": estado,
      "momento": ahora,
      "saliente": llamada.isOutgoing,
    ]

    if llamada.hasEnded {
      let inicio = inicios[id] ?? ahora
      let conexion = conexiones[id]
      inicios.removeValue(forKey: id)
      conexiones.removeValue(forKey: id)
      if !llamada.isOutgoing, let conectada = conexion {
        let entrante: [String: Any] = [
          "inicio": inicio,
          "conectada": conectada,
          "fin": ahora,
          "duracionSeg": Int(((ahora - conectada) / 1000).rounded()),
        ]
        if let json = try? JSONSerialization.data(withJSONObject: entrante),
          let texto = String(data: json, encoding: .utf8)
        {
          UserDefaults.standard.set(texto, forKey: CLAVE_ENTRANTE)
          datos["entrante"] = texto
        }
      }
    }
    sendEvent(EVENTO, datos)
  }
}

final class DelegadoLlamadas: NSObject, CXCallObserverDelegate {
  private let alCambiar: (CXCall) -> Void

  init(alCambiar: @escaping (CXCall) -> Void) {
    self.alCambiar = alCambiar
  }

  func callObserver(_ callObserver: CXCallObserver, callChanged call: CXCall) {
    alCambiar(call)
  }
}
