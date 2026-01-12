-- Verificar estructura de la tabla usuarios
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'usuarios' 
ORDER BY ordinal_position;

-- Verificar usuarios y sus roles
SELECT id, username, email, rol, verificado FROM usuarios;

-- Si es necesario, actualizar un usuario a administrador
-- UPDATE usuarios SET rol = 'administrador' WHERE id = 1;

-- Verificar estructura de la tabla multas
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'multas' 
ORDER BY ordinal_position;