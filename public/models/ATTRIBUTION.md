# 3D model attribution

Source: BodyParts3D, (c) The Database Center for Life Science, licensed under CC Attribution 4.0 International
(https://creativecommons.org/licenses/by/4.0/). Dataset: https://lifesciencedb.jp/bp3d/
Licence page: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html

Reference: Mitsuhashi N. et al., "BodyParts3D: 3D structure database for anatomical concepts", Nucleic Acids Research, 2009.

Files were obtained from two public mirrors:
- https://github.com/ashemag/human-atlas (release 4 geometry)
- https://github.com/Kevin-Mattheus-Moerman/BodyParts3D (release 3: liver, lungs,
  latissimus dorsi, internal oblique and temporalis)

The second mirror still carries the dataset's original notice, CC BY-SA 2.1 Japan. The rights holder's current licence
page says CC BY 4.0, which is what we rely on. Check it yourself before commercial use.

## Changes made for MediTwin
- Rescaled to metres, reoriented, grouped by organ and system, recoloured, simplified and compressed.
- Surfaces from release 3 were aligned to release 4 with an affine fit on shared landmarks
  (median error about 5 mm), so their exact position is approximate.
- The fibularis, tibialis, subscapularis and levator scapulae muscles and the iliotibial tract were listed with the
  bones in the mirror. We moved them to the muscular system.
- The bladder surface was subdivided and smoothed because the source mesh is very coarse.
- Skin under a neutral covering was removed. The covering is our own geometry.
- **Spinal cord and body nerves are schematic.** We generated them along real bones and vessels. They aren't scan data.
- Centre lines for flow arrows were computed from the vessel and gut meshes, with some joins drawn by hand.

## Limits
One adult male body. Some muscles are missing from the source, including rectus abdominis, transversus abdominis and
most muscles of the face. Simplified for education. Not for clinical, surgical or diagnostic use.
