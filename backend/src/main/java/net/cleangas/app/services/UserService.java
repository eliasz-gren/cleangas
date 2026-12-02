package net.cleangas.app.services;

import net.cleangas.app.data.User;
import net.cleangas.app.data.repository.UserRepository;
import net.cleangas.app.exceptions.NotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class UserService {

    private final UserRepository repository;

    public UserService(UserRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<User> getAll() {
        return repository.findAll();
    }

    @Transactional(readOnly = true)
    public User getById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new NotFoundException("User not found"));
    }

    @Transactional()
    public User create(User user) {
        return repository.save(user);
    }

    @Transactional()
    public void delete(Long id) {
        repository.deleteById(id);
    }
}