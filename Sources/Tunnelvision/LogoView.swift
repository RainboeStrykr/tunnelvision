import SwiftUI

/// The Tunnelvision logo: a bright spotlight at the centre of a dark field.
struct LogoView: View {
    var body: some View {
        GeometryReader { geo in
            let s = min(geo.size.width, geo.size.height)
            ZStack {
                RoundedRectangle(cornerRadius: s * 0.225, style: .continuous)
                    .fill(LinearGradient(colors: [Color(red: 0.06, green: 0.07, blue: 0.10),
                                                  Color(red: 0.11, green: 0.13, blue: 0.20)],
                                         startPoint: .top, endPoint: .bottom))
                Circle()
                    .fill(RadialGradient(colors: [Color(red: 0.49, green: 0.55, blue: 0.78).opacity(0.45), .clear],
                                         center: .center, startRadius: 0, endRadius: s * 0.4))
                Circle()
                    .strokeBorder(.white.opacity(0.28), lineWidth: max(1, s * 0.01))
                    .frame(width: s * 0.58, height: s * 0.58)
                Circle()
                    .fill(RadialGradient(colors: [Color(red: 0.98, green: 0.96, blue: 0.90),
                                                  Color(red: 0.98, green: 0.96, blue: 0.90).opacity(0.9), .clear],
                                         center: .center, startRadius: 0, endRadius: s * 0.24))
                    .frame(width: s * 0.5, height: s * 0.5)
            }
            .frame(width: s, height: s)
        }
        .aspectRatio(1, contentMode: .fit)
    }
}
