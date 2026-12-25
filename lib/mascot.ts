// Settings for Dung, the FTC mascot, on the Home page.
// Dung's 3D model is public/mascot/dung.glb, built in Blender by scripts/mascot/build_dung.py
// (the editable Blender file is assets/mascot/dung.blend). Leave `modelUrl` empty to use the
// simpler built-in model in components/mascot/dung-model.tsx instead.
// Where Dung stands is set on the page with <DungSpot id="..." pose="..." />; as visitors
// scroll, Dung flies to the spot nearest the middle of the screen.

export type DungSpotId = "hero" | "about" | "activities" | "join"

export const mascot = {
  name: "Dung",
  modelUrl: "/mascot/dung.glb",
  // What Dung says at each spot. Clicking Dung shows the next line.
  lines: {
    hero: [
      "Xin chào! Mình là Dung, linh vật của FTC.",
      "Bấm vào mình lần nữa xem nào!",
      "Kéo xuống để cùng mình khám phá FTC nhé!",
    ],
    about: ["FTC là cộng đồng sinh viên UEL yêu thích công nghệ tài chính.", "Tìm hiểu thêm về FTC ở đây nhé!"],
    activities: ["Đây là những hoạt động nổi bật của FTC!", "Bấm vào đây để xem mọi hoạt động."],
    join: ["Muốn trở thành thành viên FTC? Ứng tuyển thôi!", "Mình đợi bạn ở FTC nhé!"],
  } satisfies Record<DungSpotId, string[]>,
}
