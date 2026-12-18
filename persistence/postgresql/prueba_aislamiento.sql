-- Ejecutar en una base desechable, después de esquema_borrador.sql, como superusuario.
\set ON_ERROR_STOP on
CREATE ROLE app_test NOLOGIN;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_test;

INSERT INTO users(id,email,display_name) VALUES
 ('00000000-0000-0000-0000-000000000001','a@example.test','A'),
 ('00000000-0000-0000-0000-000000000002','b@example.test','B'),
 ('00000000-0000-0000-0000-000000000003','c@example.test','C');
INSERT INTO couples(id) VALUES
 ('10000000-0000-0000-0000-000000000001'),('10000000-0000-0000-0000-000000000002');
INSERT INTO couple_members VALUES
 ('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001',1),
 ('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002',2);
INSERT INTO worlds(id,couple_id) VALUES
 ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001'),
 ('20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000002');
INSERT INTO sessions(world_id,couple_id,idempotency_key) VALUES
 ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','k1');

DO $$
BEGIN
  BEGIN
    INSERT INTO couple_members VALUES
     ('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000003',3);
    RAISE EXCEPTION 'FALLO: entró un tercer miembro';
  EXCEPTION WHEN check_violation THEN RAISE NOTICE 'OK: no hay tercer miembro';
  END;
  BEGIN
    INSERT INTO sessions(world_id,couple_id,idempotency_key) VALUES
     ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','k2');
    RAISE EXCEPTION 'FALLO: dos sesiones vivas';
  EXCEPTION WHEN unique_violation THEN RAISE NOTICE 'OK: una sola sesión viva por mundo';
  END;
  BEGIN
    INSERT INTO world_objects(world_id,couple_id,asset_key,transform) VALUES
     ('20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','taza','{}');
    RAISE EXCEPTION 'FALLO: objeto en mundo ajeno';
  EXCEPTION WHEN foreign_key_violation THEN RAISE NOTICE 'OK: no se escribe en mundo ajeno';
  END;
END $$;

SET ROLE app_test;
DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM worlds;
  IF n <> 0 THEN RAISE EXCEPTION 'FALLO: sin pareja fijada se ven % mundos', n; END IF;
  PERFORM set_config('app.couple_id','10000000-0000-0000-0000-000000000001', true);
  SELECT count(*) INTO n FROM worlds;
  IF n <> 1 THEN RAISE EXCEPTION 'FALLO: se ven % mundos', n; END IF;
  UPDATE worlds SET season='summer' WHERE id='20000000-0000-0000-0000-000000000002';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'FALLO: se modificó un mundo ajeno'; END IF;
  RAISE NOTICE 'OK: aislamiento por fila';
END $$;
RESET ROLE;
