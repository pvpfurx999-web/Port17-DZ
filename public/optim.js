// Склейка частей модели в один меш (1 отрисовка, 1 скелет) + склейка дублей вершин + упрощённая версия для дали.
function optimizeModel(T,root,tiles){
 root.updateMatrixWorld(true);
 const parts=[];root.traverse(o=>{if(o.isSkinnedMesh)parts.push(o)});
 const first=parts[0],B0=first.bindMatrix,B0i=B0.clone().invert(),bones=[],inv=[],src=[];
 const boneId=(b,m)=>{let i=bones.findIndex((x,k)=>x===b&&inv[k].equals(m));if(i<0){i=bones.push(b)-1;inv.push(m.clone())}return i};
 const v=new T.Vector3();
 for(const p of parts){const g=p.geometry,a=g.attributes,sk=p.skeleton,M=B0i.clone().multiply(p.bindMatrix),N=new T.Matrix3().getNormalMatrix(M),
  map=sk.bones.map((b,i)=>boneId(b,sk.boneInverses[i])),t=tiles&&tiles.of(p.name);
  const n=g.index?g.index.count:a.position.count;
  for(let k=0;k<n;k++){const i=g.index?g.index.getX(k):k,d=[];
   v.fromBufferAttribute(a.position,i).applyMatrix4(M);d.push(v.x,v.y,v.z);
   v.fromBufferAttribute(a.normal,i).applyMatrix3(N).normalize();d.push(v.x,v.y,v.z);
   let U=a.uv.getX(i),V=a.uv.getY(i);
   if(t){const f=x=>x<0||x>1?x-Math.floor(x):x;U=(t[0]+.002+f(U)*.996)/3;V=(1-t[1]+.002+f(V)*.996)/2}
   d.push(U,V);
   for(let j=0;j<4;j++){const w=a.skinWeight.array[i*4+j];d.push(w?map[a.skinIndex.array[i*4+j]]:0)}
   for(let j=0;j<4;j++)d.push(a.skinWeight.array[i*4+j]);
   src.push(d)}}
 const build=cell=>{const seen=new Map(),verts=[],idx=[],tri=[];
  for(let k=0;k<src.length;k++){const d=src[k],key=cell?[0,1,2].map(j=>Math.round(d[j]/cell)).join()+','+Math.round(d[6]*48)+','+Math.round(d[7]*48):d.join();
   let id=seen.get(key);if(id===undefined){id=verts.push(d)-1;seen.set(key,id)}tri.push(id);
   if(tri.length===3){if(tri[0]!==tri[1]&&tri[1]!==tri[2]&&tri[0]!==tri[2])idx.push(...tri);tri.length=0}}
  const g=new T.BufferGeometry(),att=(name,off,size,Type)=>{const arr=new Type(verts.length*size);verts.forEach((d,i)=>{for(let j=0;j<size;j++)arr[i*size+j]=d[off+j]});g.setAttribute(name,new T.BufferAttribute(arr,size))};
  att('position',0,3,Float32Array);att('normal',3,3,Float32Array);att('uv',6,2,Float32Array);att('skinIndex',8,4,Uint16Array);att('skinWeight',12,4,Float32Array);
  g.setIndex(idx);return g};
 // размер ячейки упрощения: ~2.5 см для модели высотой 1.8 м
 const box=new T.Box3();for(const d of src)box.expandByPoint(v.set(d[0],d[1],d[2]));const s=box.getSize(new T.Vector3()),H=Math.max(s.x,s.y,s.z);
 const hi=build(0),lo=build(H*.014);
 const mesh=new T.SkinnedMesh(hi,first.material);mesh.name='merged';mesh.position.copy(first.position);mesh.quaternion.copy(first.quaternion);mesh.scale.copy(first.scale);
 first.parent.add(mesh);mesh.bind(new T.Skeleton(bones,inv),B0.clone());
 parts.forEach(p=>p.parent.remove(p));
 return{hi,lo,mesh}}
