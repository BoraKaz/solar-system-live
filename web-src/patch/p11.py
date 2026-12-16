p='app.tsx'
s=open(p).read()
old = """      const q: Q4 = [
        sX * cY * cZ - cX * sY * sZ,
        cX * sY * cZ + sX * cY * sZ,
        cX * cY * sZ + sX * sY * cZ,
        cX * cY * cZ - sX * sY * sZ,
      ];"""
new = """      // Euler (beta, alpha, -gamma) in 'YXZ' order, as in the three.js DeviceOrientationControls reference.
      const s1 = sX, c1 = cX, s2 = sZ, c2 = cZ, s3 = -sY, c3 = cY;
      const q: Q4 = [
        s1 * c2 * c3 + c1 * s2 * s3,
        c1 * s2 * c3 - s1 * c2 * s3,
        c1 * c2 * s3 - s1 * s2 * c3,
        c1 * c2 * c3 + s1 * s2 * s3,
      ];"""
assert s.count(old) == 1
s = s.replace(old, new)
open(p,'w').write(s)
print('ok')
