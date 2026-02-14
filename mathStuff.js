const canvas = document.getElementById("c")
const ctx = canvas.getContext("2d")
let canvasWidth = 1200
let canvasHeight = 800


let viewportWidth = 600
let viewportHeight = 400
//camera stuff
let cameraPos =[0,0,0]
let focalLength = 300
let cameraOrientation = [0,0,0]

//meth
function degToRad(d){
    return (d*Math.PI/180)
}
function dot(v,w){
    return v[0] * w[0]+v[1]*w[1]+v[2]*w[2]
}
function cross(v,w){
    return [v[1]*w[2]-v[2]*w[1],v[2]*w[0]-v[0]*w[2],v[0]*w[1]-v[1]*w[0]];
}
function scale(v,s){
    return[v[0]*s,v[1]*s,v[2]*s]
}
function add(v,w){
    return[v[0]+w[0],v[1]+w[1],v[2]+w[2]]
}
function subtract(v,w){
    return[v[0]-w[0],v[1]-w[1],v[2]-w[2]]
}
function normalise(v){
    const mag = Math.sqrt(dot(v,v))
    return [v[0]/mag,v[1]/mag,v[2]/mag];
}
function magnitude(v){
    const mag = Math.sqrt(dot(v,v))
    return mag
}
function getRandomKeyboardCharacter(length) {
var result = '';
var characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'; 
var charactersLength = characters.length; 
for (var i = 0; i < length; i++) {
result += characters.charAt(Math.floor(Math.random() * charactersLength)); 
}
return result;
}
//spheres
class Sphere{
    constructor(origin,colour3,radius){
        this.origin = origin
        this.colour3 = colour3
        this.radius = radius
    }
}

class Light{
    constructor(type,intensity,position,direction){
        this.type = type
        this.intensity = intensity
        this.position = position
        this.direction = direction
    }
}

class Scene{
    constructor(){
        this.spheres=[];
        this.lights=[];
    }
    addSphere(sphere){
        this.spheres.push(sphere);
        return sphere;
    }
    addLight(light){
        this.lights.push(light);
        return light;
    }
}

const scene = new Scene();
scene.addSphere(new Sphere([10,0,30],[255,0,0],10))
scene.addSphere(new Sphere([0,5,28],[0,255,0],10))
scene.addSphere(new Sphere([-10,0,30],[0,0,255],10))
scene.addSphere(new Sphere([-10,-5,20],[0,255,255],5))
scene.addSphere(new Sphere([-5,-5,20],[255,0,255],3))
scene.addSphere(new Sphere([7,-5,10],[255,255,0],1))
scene.addLight(new Light("ambient",0.2))
scene.addSphere(new Sphere([0,-2.01,5],[255,255,255],0.1))
scene.addLight(new Light("point",0.6,[0,-2,5]))
//scene.addLight(new Light("directional",0.2,null,[1,4,4]))
//give a point on the canvas and turn it into a point on the viewport(3d space)

function rotateCameraToWorld(v,angles){
  const rx=degToRad(angles[0]),ry=degToRad(angles[1]),rz=degToRad(angles[2]);
  let cosZ = Math.cos(rz), sinZ = Math.sin(rz);
  let x1 = v[0]*cosZ - v[1]*sinZ;
  let y1 = v[0]*sinZ + v[1]*cosZ;
  let z1 = v[2];

  let cosX = Math.cos(rx), sinX = Math.sin(rx);
  let x2 = x1;
  let y2 = y1*cosX - z1*sinX;
  let z2 = y1*sinX + z1*cosX;

  let cosY = Math.cos(ry), sinY = Math.sin(ry);
  let x3 = x2*cosY + z2*sinY;
  let y3 = y2;
  let z3 = -x2*sinY + z2*cosY;

  return [x3, y3, z3];
}

function canvasToViewport(xpos,ypos){
    return([xpos*(viewportWidth/canvasWidth),ypos*(viewportHeight/canvasHeight),focalLength])
}

//paint a pixel but its normal coord system
function paintPixel(xpos,ypos,colour3){
    let center=[canvasWidth/2,canvasHeight/2]
    ctx.fillStyle = "rgb("+colour3[0]+","+colour3[1]+","+colour3[2]+")"
    //ctx.fillRect(center[0]+xpos,center[1]-ypos,1,1);
    ctx.font = "15px serif";
    ctx.fillText(getRandomKeyboardCharacter(1), center[0]+xpos,center[1]-ypos);
}

function intersectRaySphere(originVector,directionVector,sphere){
    let r=sphere.radius
    let C0 = subtract(originVector, sphere.origin)

    let a = dot(directionVector,directionVector)
    let b = dot(C0,directionVector)* 2
    let c = dot(C0,C0)-r*r

    let discriminant = b*b-4*a*c
    if (discriminant<0){
        return [Infinity,Infinity]
    }
    let t1=(-b+Math.sqrt(discriminant))/(2*a)
    let t2=(-b-Math.sqrt(discriminant))/(2*a)
    return [t1,t2]
}

function computeLighting(positionVector,normalVector){
    let i=0
    let L = null
    for (let j =0;j<scene.lights.length;j++){
        const light = scene.lights[j]; 
        if (light.type=="ambient"){
            i+=light.intensity
        }else{
            if(light.type=="point"){
                L = subtract(light.position,positionVector)
            }else{
                L = light.direction
            }
            L = normalise(L)
        let n_dot_l = dot(normalVector,L)
        if (n_dot_l>0){
            i+=light.intensity*n_dot_l/(magnitude(normalVector)*magnitude(L))
        }
        }
    }
    return i
}

function traceRay(originVector,directionVector,t_min,t_max){
    let closest_t = Infinity
    let closest_sphere = null
    for (let i=0; i< scene.spheres.length;i++) {
        const sphere = scene.spheres[i];
        let [t1,t2]=intersectRaySphere(originVector,directionVector,sphere)
        if (t1>t_min && t1<t_max && t1<closest_t){
            closest_t = t1;
            closest_sphere = sphere;
        }
        if (t2>t_min && t2<t_max && t2<closest_t){
            closest_t = t2;
            closest_sphere = sphere;
        }
        
    }
    if (closest_sphere ==null){
            return([0,0,0])
        }
    let positionVector = add(cameraPos,scale(directionVector,closest_t))
    let normalVector = normalise(subtract(positionVector,closest_sphere.origin))

    return scale(closest_sphere.colour3,computeLighting(positionVector, normalVector))
}
//for each pixel on the canvas, 
// determine which square on the viewport corresponds to this pixel
// determine the color seen through that square
//paint the pixel with that color



function render(){
    ctx.clearRect(0, 0, canvas.width, canvas.height);
for (let x=-canvasWidth/2;x<canvasWidth/2;x=x+11){
    for (let y=-canvasHeight/2;y<canvasHeight/2;y=y+11){
        let dir_camera = canvasToViewport(x,y)
        let dir_world = rotateCameraToWorld(dir_camera,cameraOrientation)

        let directionVector = normalise(dir_world)
        let colour3= traceRay(cameraPos, directionVector, 0.001, Infinity)
        paintPixel(x, y, colour3)
}
}
}
render()
//slider go brr
function setupSlider(sliderId, outputId, label, onChange) {
  const slider = document.getElementById(sliderId);
  const output = document.getElementById(outputId);

  output.textContent = `${label}: ${slider.value}`;

  slider.addEventListener("input", () => {
    output.textContent = `${label}: ${slider.value}`;
    onChange(parseFloat(slider.value));
    render(); // re-render scene
  });
}

setupSlider("camX", "camXPos", "cam X pos", v => cameraPos[0] = v);
setupSlider("camY", "camYPos", "cam Y pos", v => cameraPos[1] = v);
setupSlider("camZ", "camZPos", "cam Z pos", v => cameraPos[2] = v);

setupSlider("camXr", "camXRot", "cam X rot", v => cameraOrientation[0] = v);
setupSlider("camYr", "camYRot", "cam Y rot", v => cameraOrientation[1] = v);
setupSlider("camZr", "camZRot", "cam Z rot", v => cameraOrientation[2] = v);
