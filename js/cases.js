// IDs match the source folders. Yaw and elevation are in radians.
// A missing paper page means the description is based on the supplied GLB pair.
export const examples = [
  { id:1, name:'Dragon knight', text:'Replace the original wings with the wings in the reference image.', ref:'wings', refAlt:'Ivory wings with gold trim and turquoise details', fig:'2', page:3, yaw:0.30, pitch:0.10 },
  { id:13, name:'Mermaid', text:'Replace the jellyfish on the left with an octopus.', page:5, yaw:-0.16 },
  { id:15, name:'Locomotive', text:'Replace the spiky front plow with a rounded front.', page:5, yaw:0.73, pitch:0.23, span:0.94 },
  { id:12, name:'Tiger warrior', text:'Remove the black neck scarf.', page:5, yaw:0.28, pitch:0.08 },
  { id:7, name:'Crystal mage', text:'Replace the mace with a bouquet of red roses.', ref:'roses', refAlt:'A bouquet of red roses', fig:'1', page:2, yaw:-0.15 },
  { id:4, name:'Forest guardian', text:'Remove the head.', fig:'4', page:7, yaw:0.32 },
  { id:6, name:'Covered wagon', text:'Replace the left front wheel with a triangular, metal-rimmed wheel.', yaw:-0.66, pitch:0.23, span:1.05 },
  { id:10, name:'Skeleton wizard', text:'Replace the bone staff with a wooden staff.', fig:'1', page:2, yaw:0.45 },
  { id:9, name:'Princess', text:'Remove the crown from the head.', fig:'C2', page:14, yaw:0.22 },
  { id:11, name:'Blacksmith', text:'Replace the anvil on the belt with a double-headed axe.', yaw:0.16 },
  { id:14, name:'Flower pot', text:'Replace the top blue flower with a purple tulip.', page:5, yaw:0.28, pitch:0.22 },
  { id:5, name:'Globe', text:'Replace the stand base with a wood base.', fig:'4', page:7, yaw:0.52 },
  { id:3, name:'Giant', text:'Replace the blue bandana with a metal helmet.', yaw:0.31, pitch:0.18 },
  { id:8, name:'Race car', text:'Replace the chicken with a fox.', fig:'1', page:2, yaw:0.70, pitch:0.19, span:1.10 },
  { id:2, name:'Potted plant', text:'Replace the pot with a pumpkin.', fig:'C1', page:13, yaw:0.25, pitch:0.18 },
  { id:16, name:'Bathroom set', text:'Replace the bathtub with a table.', fig:'1', page:2, yaw:0.56, pitch:0.30, span:1.26 }
]
export const fileID = n => String(n).padStart(2, '0')
